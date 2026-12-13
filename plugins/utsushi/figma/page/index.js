var __defProp = Object.defineProperty;
var __returnValue = (v) => v;
function __exportSetter(name, newValue) {
  this[name] = __returnValue.bind(null, newValue);
}
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, {
      get: all[name],
      enumerable: true,
      configurable: true,
      set: __exportSetter.bind(all, name)
    });
};
var __esm = (fn, res, err) => () => {
  if (fn)
    try {
      res = fn(fn = 0);
    } catch (e) {
      err = [e];
    }
  if (err)
    throw err[0];
  return res;
};

// node_modules/@ui-sdk/core/dist/foundation/kernel/dev-stub.js
function emit(_event) {}
function warn(_message, _from, _detail) {}
function warnMissing(slots, _from) {
  return slots;
}
function exposeShortcuts(_list) {}
function checkRoles(_slots, _from) {}
function checkRole(_definition, _slot, _own, _role, _from, _live) {}
function checkFocus(_focus, _slot, _el, _from) {}
function expectControlled(_instance, _info, _current) {}
function forgetControlled(_instance) {}
function heardControlled(_instance, _options) {}
function measured(read) {
  read();
}
function checkEvent(_reason, _event, _from) {}
function checkPrevented(_name, _prevented, _details, _from) {}
function checkControlled(_from, _keys, _options) {}
var dev = false, isMeasuring = () => false;
var init_dev_stub = () => {};

// node_modules/@ui-sdk/core/dist/foundation/kernel/after-bind.js
function afterBind(write) {
  pending.add(write);
  if (!scheduled2) {
    scheduled2 = true;
    queueMicrotask(runBindWrites);
  }
}
function runBindWrites() {
  scheduled2 = false;
  try {
    for (const write of pending) {
      pending.delete(write);
      write();
    }
  } finally {
    if (pending.size && !scheduled2) {
      scheduled2 = true;
      queueMicrotask(runBindWrites);
    }
  }
}
var pending, scheduled2 = false;
var init_after_bind = __esm(() => {
  pending = /* @__PURE__ */ new Set;
});

// node_modules/@ui-sdk/core/dist/foundation/platform/style.js
function setStyle(el, name, value) {
  const previous = el.style.getPropertyValue(name);
  const priority = el.style.getPropertyPriority(name);
  el.style.setProperty(name, value);
  const ours = el.style.getPropertyValue(name);
  return () => {
    if (el.style.getPropertyValue(name) !== ours) {
      return;
    }
    if (previous) {
      el.style.setProperty(name, previous, priority);
    } else {
      el.style.removeProperty(name);
    }
  };
}
function registerUninherited(names) {
  if (typeof CSS === "undefined" || !CSS.registerProperty) {
    return;
  }
  for (const name of names) {
    if (registered.has(name)) {
      continue;
    }
    registered.add(name);
    try {
      CSS.registerProperty({ name, syntax: "*", inherits: false });
    } catch {}
  }
}
function pageNonce(doc) {
  if (nonces.has(doc)) {
    return nonces.get(doc);
  }
  let meta;
  for (let at = doc;at && !meta; at = at.defaultView?.frameElement?.ownerDocument) {
    meta = at.head?.querySelector('meta[property="csp-nonce"]');
  }
  const nonce = meta ? meta.nonce || meta.getAttribute("nonce") || "" : null;
  nonces.set(doc, nonce);
  return nonce;
}
function writeStyle(doc, id, css) {
  if (!doc.head) {
    return;
  }
  const view = doc.defaultView;
  if (pageNonce(doc) === "" && view && "adoptedStyleSheets" in doc) {
    adoptStyle(doc, view, id, css);
  } else {
    appendStyle(doc, id, css);
  }
}
function appendStyle(doc, id, css) {
  const existing = doc.getElementById(id);
  if (existing) {
    if (styleText.get(existing) === css) {
      return;
    }
    if (existing.textContent !== css) {
      existing.textContent = css;
    }
    styleText.set(existing, css);
    return;
  }
  const style = doc.createElement("style");
  style.id = id;
  const nonce = pageNonce(doc);
  if (nonce) {
    style.nonce = nonce;
  }
  style.textContent = css;
  styleText.set(style, css);
  const ours = doc.head.querySelectorAll(':scope > style[id^="ui-sdk-"]');
  if (ours.length) {
    ours[ours.length - 1].after(style);
  } else {
    doc.head.prepend(style);
  }
}
function adoptStyle(doc, view, id, css) {
  let sheets = adopted2().get(doc);
  if (!sheets) {
    adopted2().set(doc, sheets = /* @__PURE__ */ new Map);
  }
  let entry = sheets.get(id);
  if (!entry) {
    sheets.set(id, entry = { sheet: new view.CSSStyleSheet, css: "" });
  }
  if (entry.css !== css) {
    entry.sheet.replaceSync(css);
    entry.css = css;
  }
  if (!doc.adoptedStyleSheets.includes(entry.sheet)) {
    doc.adoptedStyleSheets = [...doc.adoptedStyleSheets, entry.sheet];
  }
}
function enforceHidden(doc) {
  writeStyle(doc, "ui-sdk-hidden", '@layer ui-sdk { :where([data-slot][hidden]:not([hidden="until-found"])) { display: none !important } }');
}
function ahead(work) {
  if (typeof window === "undefined") {
    return;
  }
  if (!performance.getEntriesByType("paint").length) {
    work();
  } else if (queued) {
    queued.push(work);
  } else {
    queued = [work];
    (window.requestIdleCallback ?? setTimeout)(() => {
      const jobs = queued;
      queued = undefined;
      jobs.forEach((job) => job());
    });
  }
}
function afterPaint(work) {
  let timer;
  const frame = requestAnimationFrame(() => {
    timer = setTimeout(work);
  });
  return () => {
    cancelAnimationFrame(frame);
    clearTimeout(timer);
  };
}
var registered, adopted2 = () => globalThis[/* @__PURE__ */ Symbol.for("ui-sdk.styles@1")] ??= /* @__PURE__ */ new WeakMap, nonces, styleText, queued, entering;
var init_style = __esm(() => {
  registered = /* @__PURE__ */ new Set;
  nonces = /* @__PURE__ */ new WeakMap;
  styleText = /* @__PURE__ */ new WeakMap;
  entering = /* @__PURE__ */ new WeakSet;
});

// node_modules/@ui-sdk/core/dist/foundation/kernel/events.js
function on(target, type, listener, options) {
  target.addEventListener(type, listener, options);
  return () => target.removeEventListener(type, listener, options);
}
function isComposing(event) {
  const key = "nativeEvent" in event ? event.nativeEvent : event;
  return key.isComposing === true || key.keyCode === 229;
}
var selectEvent = () => new Event("select", { cancelable: true });
var init_events = () => {};

// node_modules/@ui-sdk/core/dist/foundation/kernel/store.js
function markChangedInPlace(list) {
  changedInPlace.add(list);
  return list;
}
function sameValue(a, b) {
  if (Object.is(a, b)) {
    return true;
  }
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) {
    return false;
  }
  if (changedInPlace.has(a) || changedInPlace.has(b)) {
    return false;
  }
  return a.every((item, index) => Object.is(item, b[index]));
}
function sameSlotState(a, b) {
  return sameWithin(a, b, undefined);
}
function sameWithin(a, b, open) {
  if (Object.is(a, b)) {
    return true;
  }
  const arrays = Array.isArray(a) && Array.isArray(b);
  if (!arrays && !(isPlainObject(a) && isPlainObject(b))) {
    return false;
  }
  if (open) {
    for (let index = 0;index < open.length; index += 2) {
      if (open[index] === a && open[index + 1] === b) {
        return true;
      }
    }
  }
  const within = open ?? [];
  within.push(a, b);
  try {
    if (arrays) {
      const left2 = a;
      const right2 = b;
      if (left2.length !== right2.length || changedInPlace.has(left2) || changedInPlace.has(right2)) {
        return false;
      }
      for (let index = 0;index < left2.length; index++) {
        if (!sameWithin(left2[index], right2[index], within)) {
          return false;
        }
      }
      return true;
    }
    const left = a;
    const right = b;
    const keys = Object.keys(left);
    if (keys.length !== Object.keys(right).length) {
      return false;
    }
    for (const key of keys) {
      if (!(key in right) || !sameWithin(left[key], right[key], within)) {
        return false;
      }
    }
    return true;
  } finally {
    within.length -= 2;
  }
}
function createStore2(initial, live) {
  let state = initial;
  let followed;
  let merged;
  let reading = false;
  let viewed;
  const listeners = /* @__PURE__ */ new Set;
  const skipping = /* @__PURE__ */ new Map;
  let fanout;
  const meta = {
    state: initial,
    renders: 0,
    writes: 0,
    touch: () => notify([], state, false, false),
    skipping
  };
  const store = {
    get() {
      return viewed ?? withFollowed();
    },
    set(patch, delivered = false) {
      if (followed && !delivered && !reading) {
        const over = withFollowed();
        if (over !== state) {
          const rest = { ...over };
          for (const key in patch) {
            delete rest[key];
          }
          store.set(rest, true);
        }
      }
      let changed;
      for (const key in patch) {
        if (!sameValue(state[key], patch[key])) {
          (changed ??= []).push(key);
        }
      }
      if (!changed) {
        return;
      }
      const previous = state;
      state = { ...state, ...patch };
      meta.state = state;
      let liveOnly = live.length > 0;
      if (liveOnly) {
        for (let index = 0;index < changed.length; index++) {
          if (!live.includes(changed[index])) {
            liveOnly = false;
            break;
          }
        }
      }
      notify(changed, previous, liveOnly, delivered);
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    setFanout(next) {
      fanout = next;
    },
    follow(read) {
      followed = read;
    },
    view(next, read) {
      const before = viewed;
      viewed = next;
      try {
        return read();
      } finally {
        viewed = before;
      }
    }
  };
  function withFollowed() {
    if (!followed || reading) {
      return state;
    }
    reading = true;
    let over;
    try {
      over = followed(state);
    } finally {
      reading = false;
    }
    if (!over) {
      return state;
    }
    if (merged?.state === state && merged.over === over) {
      return merged.result;
    }
    let result = state;
    for (const key in over) {
      if (!sameValue(state[key], over[key])) {
        result = { ...state, ...over };
        break;
      }
    }
    merged = { state, over, result };
    return result;
  }
  function notify(changed, previous, liveOnly, delivered) {
    if (!liveOnly) {
      meta.renders++;
    }
    if (!delivered) {
      meta.writes++;
    }
    for (const listener of listeners) {
      listener(liveOnly, delivered, changed);
    }
    for (const [skip, group] of skipping) {
      let notifyGroup = !changed.length;
      if (!notifyGroup) {
        for (let index = 0;index < changed.length; index++) {
          if (!Object.hasOwn(skip, changed[index])) {
            notifyGroup = true;
            break;
          }
        }
      }
      if (notifyGroup) {
        for (const listener of group) {
          listener(liveOnly, delivered, changed);
        }
      }
    }
    fanout?.(changed, previous, liveOnly, delivered);
  }
  held2.set(store, meta);
  return store;
}
function subscribeSkipping(store, skip, listener) {
  return join(held2.get(store).skipping, skip, listener);
}
function join(groups, group, listener) {
  let members = groups.get(group);
  if (!members) {
    groups.set(group, members = /* @__PURE__ */ new Set);
  }
  members.add(listener);
  return () => {
    members.delete(listener);
    if (!members.size && groups.get(group) === members) {
      groups.delete(group);
    }
  };
}
var changedInPlace, isPlainObject = (value) => {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}, held2, heldState = (store) => held2.get(store).state, writes = (store) => held2.get(store).writes, renders = (store) => held2.get(store).renders, standFor = (owner, store) => {
  held2.set(owner, held2.get(store));
}, touch = (store) => held2.get(store).touch();
var init_store = __esm(() => {
  changedInPlace = /* @__PURE__ */ new WeakSet;
  held2 = /* @__PURE__ */ new WeakMap;
});

// node_modules/@ui-sdk/core/dist/foundation/kernel/selects.js
function narrowedOf(store) {
  const found = narrowedStores.get(store);
  if (found) {
    return found;
  }
  const narrowed = {
    selectors: /* @__PURE__ */ new Map,
    selecting: /* @__PURE__ */ new Map
  };
  narrowedStores.set(store, narrowed);
  store.setFanout((changed, previous, liveOnly, delivered) => {
    const state = store.get();
    const keys = changed;
    let activeSelectors;
    const notify = (value) => {
      const selector = activeSelectors?.get(String(value));
      if (typeof selector === "function") {
        selector(liveOnly, delivered, keys);
      } else if (selector) {
        for (const listener of selector) {
          listener(liveOnly, delivered, keys);
        }
      }
    };
    for (let index = 0;index < changed.length; index++) {
      const key = changed[index];
      const movers = narrowed.selecting.get(key);
      if (!movers) {
        continue;
      }
      activeSelectors = narrowed.selectors.get(key);
      const before = previous[key];
      for (const [moved, { naming }] of movers) {
        if (moved(before, state[key], notify) === true) {
          for (const listener of naming) {
            listener(liveOnly, delivered, keys);
          }
        }
      }
    }
  });
  return narrowed;
}
function encodeSelected(value) {
  if (typeof value === "string") {
    return `s${value.length}:${value}`;
  }
  if (typeof value === "number") {
    return `n:${value}`;
  }
  if (typeof value === "boolean") {
    return value ? "t" : "f";
  }
  if (value === null) {
    return "0";
  }
  if (value === undefined) {
    return "u";
  }
  return `o:${String(value)}`;
}
function selects(reads) {
  const narrowing = Object.entries(reads).filter(([, values]) => isReader(values) || typeof values === "function" || values.length > 0);
  const valuesOf = (values, partView) => isReader(values) ? values.values(partView) : typeof values === "function" ? values(partView) : values;
  const moverOf = (key) => {
    const reader = reads[key];
    return isReader(reader) ? reader.moved : eachMoved;
  };
  const formatValues = (values) => {
    let out = `${values.length}:`;
    for (let index = 0;index < values.length; index++) {
      if (index) {
        out += ",";
      }
      out += encodeSelected(values[index]);
    }
    return out;
  };
  const staticKey = !narrowing.length ? "" : narrowing.every(([, values]) => Array.isArray(values)) ? narrowing.map(([key, values]) => `${String(key)}=${formatValues(values)}`).join("|") : undefined;
  return {
    reading(part, props, key) {
      const values = Object.hasOwn(reads, key) ? reads[key] : undefined;
      if (values === undefined || isReader(values)) {
        return;
      }
      const list = typeof values === "function" ? values(view(part, props)) : values;
      return list;
    },
    selection(part, props) {
      if (staticKey !== undefined) {
        return staticKey;
      }
      const partView = view(part, props);
      let out = "";
      for (let index = 0;index < narrowing.length; index++) {
        const [key, source] = narrowing[index];
        if (index) {
          out += "|";
        }
        out += `${String(key)}=${formatValues(valuesOf(source, partView))}`;
      }
      return out;
    },
    subscribe(part, listener, props) {
      const { store } = part;
      const leaveSkipping = subscribeSkipping(store, reads, listener);
      if (!narrowing.length) {
        return leaveSkipping;
      }
      const narrowed = narrowedOf(store);
      const partView = view(part, props);
      const joined = [];
      for (let index = 0;index < narrowing.length; index++) {
        const [key, source] = narrowing[index];
        const values = valuesOf(source, partView);
        const moved = moverOf(key);
        joined.push([key, values, moved]);
        for (let i = 0;i < values.length; i++) {
          enter(narrowed, key, values[i], listener, moved);
        }
        if (moved !== eachMoved) {
          hold(narrowed, key, moved, listener);
        }
      }
      let subscribed = true;
      return () => {
        if (!subscribed) {
          return;
        }
        subscribed = false;
        leaveSkipping();
        for (let index = 0;index < joined.length; index++) {
          const [key, values, moved] = joined[index];
          for (let i = 0;i < values.length; i++) {
            leave(narrowed, key, values[i], listener, moved);
          }
          if (moved !== eachMoved) {
            release3(narrowed, key, moved, listener);
          }
        }
      };
    }
  };
}
function enter(narrowed, key, value, listener, moved) {
  hold(narrowed, key, moved);
  let selectors = narrowed.selectors.get(key);
  if (!selectors) {
    narrowed.selectors.set(key, selectors = /* @__PURE__ */ new Map);
  }
  const name = String(value);
  const selector = selectors.get(name);
  if (!selector) {
    selectors.set(name, listener);
  } else if (typeof selector === "function") {
    if (selector !== listener) {
      selectors.set(name, /* @__PURE__ */ new Set([selector, listener]));
    }
  } else {
    selector.add(listener);
  }
}
function leave(narrowed, key, value, listener, moved) {
  const selectors = narrowed.selectors.get(key);
  const name = String(value);
  const selector = selectors?.get(name);
  if (selector === listener) {
    selectors.delete(name);
  } else if (typeof selector === "object") {
    selector.delete(listener);
    if (!selector.size) {
      selectors.delete(name);
    }
  }
  if (selectors && !selectors.size) {
    narrowed.selectors.delete(key);
  }
  release3(narrowed, key, moved);
}
function hold({ selecting }, key, moved, reader) {
  let movers = selecting.get(key);
  if (!movers) {
    selecting.set(key, movers = /* @__PURE__ */ new Map);
  }
  let mover = movers.get(moved);
  if (!mover) {
    movers.set(moved, mover = { held: 0, naming: /* @__PURE__ */ new Set });
  }
  mover.held++;
  if (reader) {
    mover.naming.add(reader);
  }
}
function release3({ selecting }, key, moved, reader) {
  const movers = selecting.get(key);
  const mover = movers?.get(moved);
  if (!movers || !mover) {
    return;
  }
  if (reader) {
    mover.naming.delete(reader);
  }
  if (--mover.held) {
    return;
  }
  movers.delete(moved);
  if (!movers.size) {
    selecting.delete(key);
  }
}
function eachMoved(before, after, notify) {
  if (before == null) {
    before = emptyLike(after, before);
  } else if (after == null) {
    after = emptyLike(before, after);
  }
  if (isRecord(before) && isRecord(after)) {
    for (const name in before) {
      if (!Object.hasOwn(after, name) || !Object.is(before[name], after[name])) {
        notify(name);
      }
    }
    for (const name in after) {
      if (!Object.hasOwn(before, name)) {
        notify(name);
      }
    }
    return;
  }
  if (!Array.isArray(before) || !Array.isArray(after)) {
    notify(before);
    notify(after);
    return;
  }
  let start = 0;
  let end = 0;
  while (start < before.length && before[start] === after[start]) {
    start++;
  }
  while (end < before.length - start && end < after.length - start && before[before.length - 1 - end] === after[after.length - 1 - end]) {
    end++;
  }
  for (let index = start;index < before.length - end; index++) {
    notify(before[index]);
  }
  for (let index = start;index < after.length - end; index++) {
    notify(after[index]);
  }
}
var isReader = (values) => typeof values === "object" && values !== null && !Array.isArray(values), narrowedStores, isRecord = (value) => !!value && Object.getPrototypeOf(value) === Object.prototype, noItems, noEntries, emptyLike = (other, missing) => Array.isArray(other) ? noItems : isRecord(other) ? noEntries : missing;
var init_selects = __esm(() => {
  init_part();
  init_store();
  narrowedStores = /* @__PURE__ */ new WeakMap;
  noItems = [];
  noEntries = {};
});

// node_modules/@ui-sdk/core/dist/foundation/kernel/part.js
function view(part, props) {
  const kept = part;
  if (kept.owner.sleeping) {
    return new AsleepView(kept, props);
  }
  const cached = kept.view;
  if (cached && cached.props === props && cached.api === part.api) {
    return cached;
  }
  const next = { id: part.id, key: part.key, props, api: part.api };
  if (props === part.props) {
    kept.view = next;
  }
  return next;
}
function lease(part) {
  if (part.dropped && !part.owner.parts.has(part.mapKey)) {
    enlist(part);
    part.dropped = false;
  }
  part.leases++;
  let held2 = true;
  return () => {
    if (!held2) {
      return;
    }
    held2 = false;
    if (--part.leases) {
      return;
    }
    const { owner } = part;
    if (!owner.released) {
      owner.released = [part];
      queueMicrotask(() => sweep(owner));
    } else {
      owner.released.push(part);
    }
  };
}
function provisional(part) {
  const { owner } = part;
  if (!owner.released) {
    owner.released = [part];
    queueMicrotask(() => sweep(owner));
  } else {
    owner.released.push(part);
  }
}
function sweep(owner) {
  const released = owner.released;
  if (!released) {
    return;
  }
  owner.released = undefined;
  for (let index = 0;index < released.length; index++) {
    const part = released[index];
    if (!part.leases && owner.parts.get(part.mapKey) === part) {
      owner.parts.delete(part.mapKey);
      const slot = owner.keyed.get(part.slot);
      if (slot === part) {
        owner.keyed.delete(part.slot);
      } else if (slot instanceof Map && slot.get(part.key) === part) {
        slot.delete(part.key);
      }
      part.dropped = true;
    }
  }
}
function ordered(owner) {
  const { parts } = owner;
  if (owner.unordered) {
    owner.unordered = false;
    let last = 0;
    let sorted = true;
    for (const part of parts.values()) {
      if (part.rank < last) {
        sorted = false;
        break;
      }
      last = part.rank;
    }
    if (!sorted) {
      const all = [...parts.values()].sort((a, b) => a.rank - b.rank);
      parts.clear();
      for (const part of all) {
        parts.set(part.mapKey, part);
      }
    }
  }
  return parts;
}
function enlist(part) {
  const { owner } = part;
  const { parts, keyed } = owner;
  part.rank = ++owner.rank;
  parts.set(part.mapKey, part);
  const slot = keyed.get(part.slot);
  if (!slot) {
    keyed.set(part.slot, part);
  } else if (slot instanceof Map) {
    slot.set(part.key, part);
  } else if (slot.key === part.key) {
    keyed.set(part.slot, part);
  } else {
    const map = /* @__PURE__ */ new Map;
    map.set(slot.key, slot);
    map.set(part.key, part);
    keyed.set(part.slot, map);
  }
}
function attrs(part, props = part.props, state = part.store.get()) {
  const owner = ownerOf(part);
  const definition = owner.slots[part.slot];
  const declared = definition.role;
  const context2 = definition.attrs || typeof declared === "function" || dev && definition.live ? view(part, props) : undefined;
  const own = definition.attrs?.(state, context2);
  const role = typeof declared === "function" ? declared(state, context2) : declared;
  if (dev) {
    checkRole(definition, part.slot, own, role, { component: owner.label, id: part.id }, definition.live?.read(state, context2));
  }
  if (own) {
    const known = slotFlags.get(definition);
    if (known === undefined) {
      slotFlags.set(definition, ("hidden" in own ? canHide : 0) | ("id" in own ? canMakeId : 0));
    } else if (!(known & canMakeId) && "id" in own) {
      slotFlags.set(definition, known | canMakeId);
    }
  }
  const authored = props.id;
  part.made = authored === undefined || own?.id !== authored ? own?.id ?? null : undefined;
  const dataSlot = owner.slotNames[part.slot] ?? (owner.slotNames[part.slot] = part.slot === "root" ? owner.name : `${owner.name}-${part.slot}`);
  const result = declared === undefined ? { "data-slot": dataSlot, ...own } : { "data-slot": dataSlot, role, ...own };
  if (declared !== undefined) {
    result.role = role;
  }
  return aliased(part, result);
}
function yieldToAuthor(attrs2, given) {
  let result;
  for (const name in attrs2) {
    if (attrs2[name] !== undefined && authorOwned.has(name) && given(name)) {
      (result ??= { ...attrs2 })[name] = undefined;
    }
  }
  return result ?? attrs2;
}
function partState(part, props = part.props, state = part.store.get()) {
  const read = definitionOf(part).state;
  return read ? read(state, view(part, props)) : emptyState;
}
function present(part, props = part.props, state = part.store.get()) {
  const read = definitionOf(part).present;
  return read ? read(state, view(part, props)) : true;
}
function followed(part, synced, props = part.props) {
  if (!synced) {
    return onlyKeys;
  }
  let names;
  const narrowed = definitionOf(part).selects;
  for (const key in synced) {
    const values = narrowed?.reading(part, props, key);
    if (!values) {
      (names ??= ["#keys"]).push(key);
    } else if (values.length) {
      names ??= ["#keys"];
      for (const value of values) {
        names.push(`${key}:${value}`);
      }
    }
  }
  return names ?? onlyKeys;
}
function touched(previous = {}, next = {}, notify) {
  let keys = false;
  for (const key in previous) {
    if (!(key in next)) {
      keys = true;
    }
  }
  for (const key in next) {
    if (!(key in previous)) {
      keys = true;
    } else if (sameValue(previous[key], next[key])) {
      continue;
    }
    notify(key);
    eachMoved(previous[key], next[key], (value) => notify(`${key}:${value}`));
  }
  if (keys) {
    notify("#keys");
  }
}
function subscribe(part, listener, props = part.props) {
  const narrowed = definitionOf(part).selects;
  const unlease = lease(part);
  const unsubscribe = narrowed ? narrowed.subscribe(part, listener, props) : subscribeSkipping(part.store, skipNone, listener);
  return () => {
    unlease();
    unsubscribe();
  };
}
function handlers(part) {
  const kept = part;
  const definition = definitionOf(part);
  if (kept.handlersFor === definition && kept.handlers) {
    return kept.handlers;
  }
  const { on: events, press: activate } = definition;
  if (!events && typeof activate !== "function") {
    kept.handlersFor = definition;
    return kept.handlers = emptyHandlers;
  }
  const result = {};
  for (const type in events) {
    const handler = events[type];
    result[type] = (event) => {
      if (event.defaultPrevented || ignoredKey(event)) {
        return;
      }
      handler(event, context2(part));
    };
  }
  if (typeof activate === "function" && !result.click) {
    result.click = (event) => {
      if (!event.defaultPrevented) {
        kept.owner.sleeping?.wake();
        activate(context2(part), event);
      }
    };
  }
  kept.handlersFor = definition;
  return kept.handlers = result;
}
function firstAsleep(view2, slot) {
  const part = view2[viewed];
  if (!part) {
    return;
  }
  let first;
  for (const other of ordered(part.owner).values()) {
    if (other.slot === slot) {
      if (other.el?.isConnected) {
        return other.key;
      }
      first ??= other.key;
    }
  }
  return first;
}
function propsRendered(part) {
  part.propsListeners?.forEach((listener) => listener());
}
function awake(part) {
  ownerOf(part).sleeping?.wake();
  return part.api;
}
function onProps(part, listener) {
  const listeners = part.propsListeners ??= /* @__PURE__ */ new Set;
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
function attachedSet(list) {
  let set = attachedSets.get(list);
  if (!set) {
    set = new Set(list);
    attachedSets.set(list, set);
  }
  return set;
}
function flagsOf(part) {
  const definition = definitionOf(part);
  let flags = slotFlags.get(definition);
  if (flags === undefined) {
    const own = definition.attrs?.(part.store.get(), view(part, part.props));
    flags = own ? ("hidden" in own ? canHide : 0) | ("id" in own ? canMakeId : 0) : 0;
    slotFlags.set(definition, flags);
  }
  return flags;
}
function bind(part, el, host = { by: "core" }) {
  const kept = part;
  const { owner } = kept;
  const listed = part.el ? kept : owner.parts.get(kept.mapKey);
  if (!listed) {
    enlist(kept);
  } else if (!part.el && listed === kept && kept.rank !== owner.rank) {
    kept.rank = ++owner.rank;
    owner.unordered = true;
  }
  const definition = definitionOf(part);
  if (dev) {
    checkShared(part, part.el, el);
    const { focus } = definition;
    checkFocus(typeof focus === "function" ? focus(part.store.get(), view(part, part.props)) : focus, part.slot, el, {
      component: owner.label,
      id: part.id
    });
  }
  const binding = {};
  part.el = el;
  kept.binding = binding;
  const cleanups = [lease(kept)];
  const flags = flagsOf(part);
  if (flags & canHide) {
    enforceHidden(el.ownerDocument);
  }
  if ((host.by === "core" || host.attaches !== "all") && (definition.on || typeof definition.press === "function")) {
    const attached = host.by === "framework" && host.attaches !== "all" ? attachedSet(host.attaches) : undefined;
    let needsAttach = host.by === "core";
    if (attached) {
      for (const type in definition.on) {
        if (!attached.has(type)) {
          needsAttach = true;
          break;
        }
      }
      if (!needsAttach && typeof definition.press === "function" && !attached.has("click")) {
        needsAttach = true;
      }
    }
    if (needsAttach) {
      const boundHandlers = handlers(part);
      for (const type in boundHandlers) {
        if (!attached || !attached.has(type)) {
          cleanups.push(on(el, type, boundHandlers[type]));
        }
      }
    }
  }
  if (definition.live) {
    cleanups.push(definition.live.attach(part, el));
  }
  if (host.by === "framework" && definition.direct) {
    cleanups.push(definition.direct.attach(part, el));
  }
  const early = definition.asleep?.(el, part);
  if (early) {
    cleanups.push(early);
  }
  const { sleeping } = owner;
  if (sleeping && definition.bind) {
    const late = () => {
      const cleanup = definition.bind?.(el, part);
      if (cleanup) {
        cleanups.push(cleanup);
      }
    };
    sleeping.binds.add(late);
    cleanups.push(() => sleeping.binds.delete(late));
  } else if (definition.bind) {
    const cleanup = definition.bind(el, part);
    if (cleanup) {
      cleanups.push(cleanup);
    }
  }
  if (flags & canMakeId && typeof MutationObserver !== "undefined") {
    cleanups.push(followId(kept, el));
  }
  return () => {
    for (let index = 0;index < cleanups.length; index++) {
      cleanups[index]();
    }
    if (kept.binding !== binding) {
      return;
    }
    part.el = kept.binding = undefined;
    if (kept.own !== undefined) {
      readIdLater(kept);
    }
  };
}
function checkShared(part, bound, el) {
  if (!part.key || !bound || bound === el) {
    return;
  }
  queueMicrotask(() => {
    if (part.el !== el || !bound.isConnected || !el.isConnected) {
      return;
    }
    const { parts, label } = ownerOf(part);
    for (const other of parts.values()) {
      if (other.el === bound) {
        return;
      }
    }
    warn(`two "${part.slot}" parts share the key "${part.key}". Give each an id or a unique value.`, {
      component: label,
      id: part.id
    });
  });
}
function ref2(part, host) {
  const kept = part;
  if (kept.ref) {
    return kept.ref;
  }
  let current = null;
  let unbind = () => {};
  return kept.ref = (el) => {
    if (el === current) {
      return;
    }
    if (dev && el) {
      checkShared(part, current, el);
    }
    unbind();
    current = el;
    unbind = el ? bind(part, el, host) : () => {};
  };
}
function aliased(part, attrs2) {
  const { owner } = part;
  if (!owner.named?.size || !references.some((name) => attrs2[name])) {
    return attrs2;
  }
  const aliases = aliasesOf(owner, part.store);
  if (!aliases.size) {
    return attrs2;
  }
  const result = { ...attrs2 };
  for (const name of references) {
    const ids = result[name];
    if (ids) {
      result[name] = ids.split(" ").map((id) => aliases.get(id) ?? id).join(" ");
    }
  }
  return result;
}
function aliasesOf(owner, store) {
  const version = renders(store);
  if (owner.aliases?.version === version) {
    return owner.aliases.map;
  }
  const map = /* @__PURE__ */ new Map;
  for (const part of owner.named) {
    const made = madeId(part);
    if (made !== undefined && made !== part.own) {
      map.set(made, part.own);
    }
  }
  owner.aliases = { version, map };
  return map;
}
function followId(part, el) {
  const id = idOf(el);
  if (part.own !== undefined || id && id !== part.made) {
    readIdLater(part);
  }
  const existing = idParts.get(el);
  if (!existing) {
    idParts.set(el, part);
    watchIds().observe(el, idWatchOptions);
  } else if (existing instanceof Set) {
    existing.add(part);
  } else if (existing !== part) {
    idParts.set(el, /* @__PURE__ */ new Set([existing, part]));
  }
  idBound++;
  let active = true;
  return () => {
    if (!active) {
      return;
    }
    active = false;
    const current = idParts.get(el);
    if (current === part) {
      idParts.delete(el);
    } else if (current instanceof Set) {
      current.delete(part);
      if (!current.size) {
        idParts.delete(el);
      }
    }
    if (!--idBound && idWatcher) {
      idWatcher.disconnect();
      idWatcher = undefined;
    }
  };
}
function watchIds() {
  if (!idWatcher) {
    idWatcher = new MutationObserver((records) => {
      for (const { target } of records) {
        const entry = idParts.get(target);
        if (entry instanceof Set) {
          for (const part of entry) {
            readIdLater(part);
          }
        } else if (entry) {
          readIdLater(entry);
        }
      }
    });
  }
  return idWatcher;
}
function readIdLater(part) {
  const { owner } = part;
  if (!owner.unread) {
    owner.unread = /* @__PURE__ */ new Set;
    afterBind(() => readIds(owner, part.store));
  }
  owner.unread.add(part);
}
function readIds(owner, store) {
  const parts = owner.unread;
  owner.unread = undefined;
  let renamed = owner.renamed === true;
  owner.renamed = undefined;
  for (const part of parts) {
    renamed = rename(part, part.el && idOf(part.el)) || renamed;
  }
  if (renamed) {
    touch(store);
  }
}
function idOf(el) {
  const id = el.id;
  return id && typeof id === "object" ? el.getAttribute("id") : id;
}
function takeOwnId(part, id) {
  if (part.el || typeof id !== "string" || !definitionOf(part).attrs) {
    return;
  }
  if (rename(part, id)) {
    ownerOf(part).renamed = true;
  }
}
function rename(part, id) {
  const made = madeId(part);
  const own = id && id !== made ? id : undefined;
  if (own === part.own) {
    return false;
  }
  const { owner } = part;
  part.own = own;
  owner.named ??= /* @__PURE__ */ new Set;
  if (own === undefined) {
    owner.named.delete(part);
  } else {
    owner.named.add(part);
  }
  owner.aliases = undefined;
  return made !== undefined;
}
function ignoredKey(event) {
  return (event.type === "keydown" || event.type === "keyup") && (typeof event.key !== "string" || isComposing(event));
}
var emptyState, emptyAttrs, emptyHandlers, viewed, ownerOf = (part) => part.owner, definitionOf = (part) => ownerOf(part).slots[part.slot], AsleepPart = class {
  slot;
  key;
  mapKey;
  id;
  store;
  props;
  el = undefined;
  owner;
  leases = 0;
  constructor(slot, key, mapKey, id, store, props, owner) {
    this.slot = slot;
    this.key = key;
    this.mapKey = mapKey;
    this.id = id;
    this.store = store;
    this.props = props;
    this.owner = owner;
  }
  get api() {
    return this.owner.api;
  }
}, AsleepView, AsleepContext = class {
  el;
  id;
  key;
  props;
  store;
  #part;
  constructor(part, props) {
    this.el = part.el;
    this.id = part.id;
    this.key = part.key;
    this.props = props;
    this.store = part.store;
    this.#part = part;
  }
  get api() {
    return awake(this.#part);
  }
}, isAsleep = (value) => value instanceof AsleepContext, context2 = (part, props = part.props) => ownerOf(part).sleeping ? new AsleepContext(part, props) : {
  el: part.el,
  id: part.id,
  key: part.key,
  props,
  store: part.store,
  api: part.api
}, authorOwned, selectedKeys = (part, props = part.props) => definitionOf(part).selects?.selection(part, props) ?? "", onlyKeys, skipNone, canHide = 1, canMakeId = 2, slotFlags, attachedSets, references, madeId = (part) => definitionOf(part).attrs?.(part.store.get(), view(part, { ...part.props, id: undefined })).id, idWatchOptions, idParts, idWatcher, idBound = 0;
var init_part = __esm(() => {
  init_after_bind();
  init_dev_stub();
  init_style();
  init_events();
  init_selects();
  init_store();
  emptyState = Object.freeze({});
  emptyAttrs = Object.freeze({});
  emptyHandlers = Object.freeze({});
  viewed = /* @__PURE__ */ Symbol();
  AsleepView = class {
    id;
    key;
    props;
    [viewed];
    constructor(part, props) {
      this.id = part.id;
      this.key = part.key;
      this.props = props;
      this[viewed] = part;
    }
    get api() {
      return awake(this[viewed]);
    }
  };
  authorOwned = /* @__PURE__ */ new Set([
    "aria-label",
    "aria-labelledby",
    "aria-description",
    "title",
    "autocomplete",
    "autocapitalize",
    "autocorrect",
    "spellcheck",
    "inputmode",
    "enterkeyhint"
  ]);
  onlyKeys = ["#keys"];
  skipNone = {};
  slotFlags = /* @__PURE__ */ new WeakMap;
  attachedSets = /* @__PURE__ */ new WeakMap;
  references = [
    "aria-activedescendant",
    "aria-controls",
    "aria-describedby",
    "aria-details",
    "aria-errormessage",
    "aria-flowto",
    "aria-labelledby",
    "aria-owns",
    "for",
    "headers"
  ];
  idWatchOptions = { attributeFilter: ["id"] };
  idParts = /* @__PURE__ */ new WeakMap;
});

// node_modules/@ui-sdk/core/dist/foundation/platform/env.js
function isIOS() {
  return isBrowser && (/iP(hone|ad|od)/.test(navigator.platform) || navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}
function isRTL(el) {
  return !!el && isBrowser && getComputedStyle(el).direction === "rtl";
}
var isBrowser;
var init_env = __esm(() => {
  isBrowser = typeof window !== "undefined" && typeof document !== "undefined";
});

// node_modules/@ui-sdk/core/dist/foundation/platform/keyboard.js
function keyboardInset(view, size, keyboard) {
  const covered = Math.max(0, size.layoutHeight - size.offsetTop - size.height);
  if (Math.abs(size.height - size.layoutHeight) <= 1) {
    pageZoom.set(view, size.scale);
  }
  if (keyboard > 0) {
    return Math.round(Math.min(keyboard, covered));
  }
  return size.scale > (pageZoom.get(view) ?? 1) + 0.01 ? 0 : Math.round(covered);
}
function trackKeyboard(el, onChange) {
  const view = el.ownerDocument.defaultView;
  const viewport = view?.visualViewport;
  if (!view || !viewport) {
    return () => {};
  }
  let current = null;
  const apply = (size) => {
    const inset = keyboardInset(view, size, 0);
    const changed = current !== null && inset !== current;
    current = inset;
    if (changed) {
      onChange?.before();
    }
    el.style.setProperty("--keyboard-inset", `${inset}px`);
    el.style.setProperty("--visual-viewport-height", `${Math.round(size.height)}px`);
    if (inset > 0) {
      el.setAttribute("data-keyboard", "");
    } else {
      el.removeAttribute("data-keyboard");
    }
    if (changed) {
      onChange?.after();
    }
  };
  const measured = early.get(view);
  apply(measured && measured.layoutHeight - measured.offsetTop - measured.height <= 1 ? measured : measureViewport(view, viewport));
  const stop = followViewport(view, viewport, apply);
  return () => {
    stop();
    el.style.removeProperty("--keyboard-inset");
    el.style.removeProperty("--visual-viewport-height");
    el.removeAttribute("data-keyboard");
  };
}
function measureViewport(view, viewport) {
  return {
    width: viewport.width,
    layoutHeight: view.innerHeight,
    height: viewport.height,
    offsetTop: viewport.offsetTop,
    scale: viewport.scale
  };
}
function shareViewport(view, viewport) {
  const followers = /* @__PURE__ */ new Set;
  const measure = (event) => {
    const size = measureViewport(view, viewport);
    for (const follow of followers) {
      follow(size, event);
    }
  };
  viewport.addEventListener("resize", measure);
  viewport.addEventListener("scroll", measure);
  const stop = () => {
    viewport.removeEventListener("resize", measure);
    viewport.removeEventListener("scroll", measure);
    followersByViewport.delete(viewport);
  };
  const shared = { followers, stop };
  followersByViewport.set(viewport, shared);
  return shared;
}
function followViewport(view, viewport, follower) {
  const { followers, stop } = followersByViewport.get(viewport) ?? shareViewport(view, viewport);
  followers.add(follower);
  return () => {
    if (followers.delete(follower) && !followers.size) {
      stop();
    }
  };
}
var pageZoom, followersByViewport, early;
var init_keyboard = __esm(() => {
  pageZoom = /* @__PURE__ */ new WeakMap;
  followersByViewport = /* @__PURE__ */ new WeakMap;
  early = /* @__PURE__ */ new WeakMap;
});

// node_modules/@ui-sdk/core/dist/foundation/platform/announce.js
function regionIn(doc, priority) {
  let found = regions.get(doc);
  if (!found) {
    regions.set(doc, found = {});
  }
  const existing = found[priority];
  if (existing?.isConnected) {
    return existing;
  }
  const region = doc.createElement("div");
  region.setAttribute("role", priority === "assertive" ? "alert" : "status");
  region.setAttribute("aria-live", priority);
  region.setAttribute("aria-atomic", "true");
  region.setAttribute("data-ui-sdk-announcer", priority === "assertive" ? "assertive" : "");
  region.style.cssText = "position:fixed;width:1px;height:1px;margin:-1px;padding:0;border:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap";
  doc.body.append(region);
  found[priority] = region;
  return region;
}
function announce(text, {
  priority = "polite",
  doc = typeof document === "undefined" ? undefined : document
} = {}) {
  if (!text) {
    return;
  }
  if (announcer) {
    return announcer(text, priority);
  }
  if (!doc?.body) {
    return;
  }
  const region = regionIn(doc, priority);
  region.textContent = "";
  clearTimeout(pending2[priority]);
  pending2[priority] = setTimeout(() => {
    region.textContent = text;
  }, 100);
}
var regions, announcer, pending2;
var init_announce = __esm(() => {
  regions = /* @__PURE__ */ new WeakMap;
  pending2 = {};
});

// node_modules/@ui-sdk/core/dist/foundation/drag-and-drop/pointer.js
function swallowNextClick(doc, untilRelease = false, pointerId) {
  const view = doc.defaultView ?? window;
  const ours = (event) => pointerId === undefined || !("pointerId" in event) || event.pointerId === pointerId;
  const swallow = (event) => {
    if (!ours(event)) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    doc.removeEventListener("click", swallow, true);
  };
  const forget = () => {
    doc.removeEventListener("click", swallow, true);
    doc.removeEventListener("pointerdown", press, true);
    doc.removeEventListener("pointerup", release, true);
    doc.removeEventListener("pointercancel", release, true);
  };
  const press = (event) => ours(event) && forget();
  const release = (event) => ours(event) && view.setTimeout(forget);
  doc.addEventListener("click", swallow, true);
  doc.addEventListener("pointerdown", press, true);
  if (!untilRelease) {
    return view.setTimeout(forget);
  }
  doc.addEventListener("pointerup", release, true);
  doc.addEventListener("pointercancel", release, true);
}
var followed2, isDragPress = (event) => followed2.has(event);
var init_pointer = __esm(() => {
  followed2 = /* @__PURE__ */ new WeakSet;
});

// node_modules/@ui-sdk/core/dist/foundation/motion/presence.js
function animateIn(el, done) {
  pendingResets.get(el)?.();
  const running = entering.delete(el) ? [] : el.getAnimations?.({ subtree: true }).filter(isTransition);
  const settled = running?.every((animation) => targetOf(animation) !== el);
  el.setAttribute("data-starting-style", "");
  if (running && settled) {
    for (const animation of el.getAnimations?.({ subtree: true }) ?? []) {
      if (isTransition(animation) && !running.some((moving) => continues(animation, moving))) {
        animation.finish();
      }
    }
  }
  let stopWaiting;
  let timer;
  const frame = requestAnimationFrame(() => timer = setTimeout(() => {
    el.removeAttribute("data-starting-style");
    if (done) {
      stopWaiting = whenFinished(el, done);
    }
  }));
  return () => {
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    stopWaiting?.();
    el.removeAttribute("data-starting-style");
  };
}
function animateEntering(el, done) {
  entering.add(el);
  return animateIn(el, done);
}
function seconds(value) {
  return value.split(",").map((part) => {
    const number = parseFloat(part) || 0;
    return part.trim().endsWith("ms") ? number / 1000 : number;
  });
}
function longest(el) {
  return Math.max(durationOf(getComputedStyle(el)), durationOf(getComputedStyle(el, "::backdrop")));
}
function durationOf(style) {
  const pairs = (durations, delays, iterations = "1") => {
    const d = seconds(durations);
    const l = seconds(delays);
    const n = iterations.split(",").map((part) => part.trim() === "infinite" ? 1 : parseFloat(part) || 1);
    return d.map((duration, index) => (duration * (n[index % n.length] ?? 1) + (l[index % l.length] ?? 0)) * 1000);
  };
  return Math.max(0, ...pairs(style.transitionDuration, style.transitionDelay), ...pairs(style.animationDuration, style.animationDelay, style.animationIterationCount));
}
function remaining(animations) {
  let longestLeft = 0;
  for (const animation of animations) {
    const timing = animation.effect?.getComputedTiming();
    const end = Number(timing?.endTime);
    if (!timing || !Number.isFinite(end)) {
      continue;
    }
    longestLeft = Math.max(longestLeft, end - (Number(timing.localTime) || 0));
  }
  return longestLeft;
}
function whenFinished(el, done) {
  let finished = false;
  const animations = el.getAnimations({ subtree: true }).filter(onClock);
  const finish = () => {
    if (finished) {
      return;
    }
    finished = true;
    clearTimeout(timer);
    done();
  };
  const timer = animations.length ? setTimeout(finish, Math.max(longest(el), remaining(animations)) + 50) : undefined;
  if (!animations.length) {
    measured(finish);
  } else {
    Promise.allSettled(animations.map((animation) => animation.finished)).then(finish);
  }
  return () => {
    finished = true;
    clearTimeout(timer);
  };
}
function writeOpen(el, open) {
  el.toggleAttribute("data-open", open);
  el.toggleAttribute("data-closed", !open);
}
function animateOutTogether(els, done) {
  let left = els.length;
  let animated = false;
  const settles = [];
  const stops = els.map((el) => exit(el, (settle, moved) => {
    settles.push(settle);
    animated ||= moved;
    if (--left > 0) {
      return;
    }
    settles.forEach((settle2) => settle2(animated));
    done();
  }));
  return () => stops.forEach((stop) => stop());
}
function exit(el, finished) {
  pendingResets.get(el)?.();
  el.removeAttribute("data-starting-style");
  el.setAttribute("data-ending-style", "");
  const wasInert = el.hasAttribute("inert");
  el.setAttribute("inert", "");
  const Observer = el.ownerDocument?.defaultView?.MutationObserver;
  let written = false;
  const owner = Observer && new Observer(() => written = true);
  owner?.observe(el, { attributeFilter: ["inert"] });
  let frame = 0;
  const reset = () => {
    cancelAnimationFrame(frame);
    pendingResets.delete(el);
    el.removeAttribute("data-ending-style");
    written ||= !!owner?.takeRecords().length;
    owner?.disconnect();
    if (!written) {
      el.toggleAttribute("inert", wasInert);
    }
  };
  const settle = (animated) => {
    if (!animated) {
      return reset();
    }
    pendingResets.set(el, reset);
    frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(reset);
    });
  };
  let isAnimating = false;
  const stop = whenFinished(el, () => finished(settle, isAnimating));
  isAnimating = true;
  return () => {
    stop();
    reset();
  };
}
var pendingResets, isTransition = (animation) => ("transitionProperty" in animation), targetOf = (animation) => animation.effect?.target, continues = (animation, moving) => targetOf(animation) === targetOf(moving) && animation.transitionProperty === moving.transitionProperty, onClock = (animation) => !animation.timeline || !("source" in animation.timeline);
var init_presence = __esm(() => {
  init_dev_stub();
  init_style();
  pendingResets = /* @__PURE__ */ new WeakMap;
});

// node_modules/@ui-sdk/core/dist/foundation/motion/rubber-band.js
function rubberBand(overshoot, dimension, coefficient = iosRubberBandCoefficient) {
  if (overshoot <= 0) {
    return 0;
  }
  return (1 - 1 / (overshoot * coefficient / dimension + 1)) * dimension;
}
function rubberBandInverse(shown, dimension, coefficient = iosRubberBandCoefficient) {
  if (shown <= 0) {
    return 0;
  }
  const ratio = Math.min(shown / dimension, 0.999999);
  return (1 / (1 - ratio) - 1) * dimension / coefficient;
}
function rubberBandSlope(overshoot, dimension, coefficient = iosRubberBandCoefficient) {
  if (overshoot <= 0) {
    return 1;
  }
  const base = overshoot * coefficient / dimension + 1;
  return coefficient / (base * base);
}
var iosRubberBandCoefficient = 0.55;
var init_rubber_band = () => {};

// node_modules/@ui-sdk/core/dist/foundation/motion/velocity.js
function leastSquaresVelocity(times, positions, start = 0, end = times.length) {
  const count = end - start;
  if (count < 2) {
    return 0;
  }
  const newest = times[end - 1];
  if (count < 4) {
    return linearSlope(times, positions, start, end);
  }
  let s0 = 0, s1 = 0, s2 = 0, s3 = 0, s4 = 0;
  let x0 = 0, x1 = 0, x2 = 0;
  for (let index = start;index < end; index++) {
    const t = times[index] - newest;
    const x = positions[index];
    const t2 = t * t;
    s0 += 1;
    s1 += t;
    s2 += t2;
    s3 += t2 * t;
    s4 += t2 * t2;
    x0 += x;
    x1 += x * t;
    x2 += x * t2;
  }
  const determinant = s0 * (s2 * s4 - s3 * s3) - s1 * (s1 * s4 - s3 * s2) + s2 * (s1 * s3 - s2 * s2);
  if (Math.abs(determinant) < 0.000000001) {
    return linearSlope(times, positions, start, end);
  }
  const numerator = s0 * (x1 * s4 - s3 * x2) - x0 * (s1 * s4 - s3 * s2) + s2 * (s1 * x2 - x1 * s2);
  return numerator / determinant;
}
function linearSlope(times, positions, start, end) {
  let meanTime = 0, meanPosition = 0;
  const count = end - start;
  for (let index = start;index < end; index++) {
    meanTime += times[index] / count;
    meanPosition += positions[index] / count;
  }
  let covariance = 0, variance = 0;
  for (let index = start;index < end; index++) {
    const dt = times[index] - meanTime;
    covariance += dt * (positions[index] - meanPosition);
    variance += dt * dt;
  }
  return variance > 0 ? covariance / variance : 0;
}
function createVelocityTracker(options = {}) {
  const { horizon, staleAfter, maxSpeed, capacity } = {
    ...defaults,
    ...options
  };
  const times = new Float64Array(capacity);
  const positions = new Float64Array(capacity);
  const windowTimes = new Float64Array(capacity);
  const windowPositions = new Float64Array(capacity);
  let count = 0;
  let newestIndex = -1;
  function add(time, position) {
    if (count > 0 && time <= times[newestIndex]) {
      return;
    }
    newestIndex = (newestIndex + 1) % capacity;
    times[newestIndex] = time;
    positions[newestIndex] = position;
    count = Math.min(count + 1, capacity);
  }
  function velocity(now) {
    if (count < 2) {
      return 0;
    }
    const newest = times[newestIndex];
    if (now - newest > staleAfter) {
      return 0;
    }
    let windowCount = 0;
    for (let age = count - 1;age >= 0; age--) {
      const index = (newestIndex - age + capacity) % capacity;
      if (newest - times[index] > horizon) {
        continue;
      }
      windowTimes[windowCount] = times[index];
      windowPositions[windowCount] = positions[index];
      windowCount++;
    }
    const fitted = leastSquaresVelocity(windowTimes, windowPositions, 0, windowCount);
    return Math.max(-maxSpeed, Math.min(maxSpeed, fitted));
  }
  function reset() {
    count = 0;
    newestIndex = -1;
  }
  return { add, velocity, reset };
}
var defaults;
var init_velocity = __esm(() => {
  defaults = {
    horizon: 70,
    staleAfter: 40,
    maxSpeed: 8,
    capacity: 20
  };
});

// node_modules/@ui-sdk/core/dist/foundation/motion/projection.js
function projectDistance(velocity, rate) {
  return velocity * rate / (1 - rate);
}
function chooseSnapTarget(input) {
  const { extent, velocity, candidates } = input;
  if (Math.abs(velocity) < input.minFlingVelocity) {
    return nearestIndex(candidates, extent);
  }
  const projected = extent + projectDistance(velocity, input.rate);
  const nextInDirection = firstBeyond(candidates, extent, Math.sign(velocity));
  let target = nearestIndex(candidates, projected);
  const isBehind = velocity > 0 ? candidates[target] <= extent + 0.5 : candidates[target] >= extent - 0.5;
  if (isBehind && nextInDirection !== -1) {
    target = nextInDirection;
  }
  if (!input.skipSnapPoints && nextInDirection !== -1) {
    target = velocity > 0 ? Math.min(target, nextInDirection) : Math.max(target, nextInDirection);
  }
  return target;
}
function nearestIndex(candidates, value) {
  let best = 0;
  for (let index = 1;index < candidates.length; index++) {
    if (Math.abs(candidates[index] - value) < Math.abs(candidates[best] - value)) {
      best = index;
    }
  }
  return best;
}
function firstBeyond(candidates, extent, direction) {
  if (direction > 0) {
    return candidates.findIndex((candidate) => candidate > extent + 0.5);
  }
  for (let index = candidates.length - 1;index >= 0; index--) {
    if (candidates[index] < extent - 0.5) {
      return index;
    }
  }
  return -1;
}
var init_projection = () => {};

// node_modules/@ui-sdk/core/dist/foundation/platform/sides.js
function physicalSide(side, rtl = false) {
  if (side === "start") {
    return rtl ? "right" : "left";
  }
  if (side === "end") {
    return rtl ? "left" : "right";
  }
  return side;
}
var opposite;
var init_sides = __esm(() => {
  opposite = {
    top: "bottom",
    bottom: "top",
    left: "right",
    right: "left"
  };
});

// node_modules/@ui-sdk/core/dist/foundation/motion/handoff.js
function handoff(input) {
  if (!input.towardMore) {
    return input.scrollAtStart ? "sheet" : "scroll";
  }
  return !input.atLargest && input.expandOnScroll ? "sheet" : "scroll";
}
var init_handoff = () => {};

// node_modules/@ui-sdk/core/dist/foundation/motion/spring.js
function solveSpring(response, dampingRatio, displacement, velocity) {
  const omega = 2 * Math.PI / (response * 1000);
  const zeta = dampingRatio;
  if (Math.abs(zeta - 1) < 0.000001) {
    return criticallyDamped(omega, displacement, velocity);
  }
  if (zeta < 1) {
    return underdamped(omega, zeta, displacement, velocity);
  }
  return overdamped(omega, zeta, displacement, velocity);
}
function underdamped(omega, zeta, x0, v0) {
  const decay = zeta * omega;
  const damped = omega * Math.sqrt(1 - zeta * zeta);
  const b = (v0 + decay * x0) / damped;
  return {
    position: (t) => Math.exp(-decay * t) * (x0 * Math.cos(damped * t) + b * Math.sin(damped * t)),
    velocity: (t) => {
      const cos = Math.cos(damped * t);
      const sin = Math.sin(damped * t);
      return Math.exp(-decay * t) * ((b * damped - decay * x0) * cos - (x0 * damped + decay * b) * sin);
    }
  };
}
function criticallyDamped(omega, x0, v0) {
  const b = v0 + omega * x0;
  return {
    position: (t) => Math.exp(-omega * t) * (x0 + b * t),
    velocity: (t) => Math.exp(-omega * t) * (b - omega * (x0 + b * t))
  };
}
function overdamped(omega, zeta, x0, v0) {
  const root = Math.sqrt(zeta * zeta - 1);
  const fast = -omega * (zeta + root);
  const slow = -omega * (zeta - root);
  const slowWeight = (v0 - fast * x0) / (slow - fast);
  const fastWeight = x0 - slowWeight;
  return {
    position: (t) => slowWeight * Math.exp(slow * t) + fastWeight * Math.exp(fast * t),
    velocity: (t) => slowWeight * slow * Math.exp(slow * t) + fastWeight * fast * Math.exp(fast * t)
  };
}
function settleTime(solver, {
  positionTolerance = 0.5,
  velocityTolerance = 0.02,
  step = 1,
  limit = 1e4
} = {}) {
  for (let t = 0;t <= limit; t += step) {
    if (Math.abs(solver.position(t)) <= positionTolerance && Math.abs(solver.velocity(t)) <= velocityTolerance) {
      return t;
    }
  }
  return limit;
}
function springLinearEasing(solver, from, to, duration, step = 1000 / 120) {
  const distance = to - from;
  if (Math.abs(distance) < 0.000001) {
    return "linear";
  }
  const stops = [];
  for (let t = 0;t < duration; t += step) {
    stops.push(round(1 + solver.position(t) / distance));
  }
  stops.push("1");
  return `linear(${stops.join(", ")})`;
}
function round(value) {
  return String(Math.round(value * 1e4) / 1e4);
}
var init_spring = () => {};

// node_modules/@ui-sdk/core/dist/foundation/motion/machine.js
function initialState(extent, restingIndex) {
  return { phase: "idle", extent, restingIndex };
}
function next(state, event, config) {
  switch (event.type) {
    case "down":
      return onDown(state, event, config);
    case "move":
      return onMove(state, event, config);
    case "up":
      return onUp(state, event, config);
    case "settled":
      return onSettled2(state);
    case "rest":
      return onRest(state, event, config);
    case "snap-to":
      return onSnapTo(state, event, config);
    case "nudge":
      return onNudge(state, event, config);
    case "close":
      return settleTo(state, config, {
        targetIndex: -1,
        motion: currentMotion(state, event.time),
        time: event.time,
        reason: "imperative",
        outcome: { type: "dismiss", reason: "imperative" }
      });
  }
}
function currentMotion(state, time) {
  if (state.phase !== "settling") {
    return { extent: state.extent, velocity: 0 };
  }
  const solver = solveSpring(state.response, state.dampingRatio, state.from - state.to, state.velocity);
  const elapsed = Math.max(0, time - state.startTime);
  return {
    extent: state.to + solver.position(elapsed),
    velocity: solver.velocity(elapsed)
  };
}
function onDown(state, event, config) {
  const slop = event.pointer === "mouse" ? config.physics.mouseSlop : config.physics.touchSlop;
  if (state.phase === "idle" && state.restingIndex >= 0) {
    return {
      state: {
        ...state,
        phase: "pending",
        originX: event.x,
        originY: event.y,
        slop
      },
      effects: none
    };
  }
  if (state.phase !== "settling") {
    return { state, effects: none };
  }
  const { extent } = currentMotion(state, event.time);
  const dragging = {
    phase: "dragging",
    extent,
    restingIndex: state.restingIndex,
    anchorY: event.y,
    anchorExtent: unconstrainExtent(extent, config),
    lastY: event.y,
    isScrollingContent: false
  };
  return {
    state: dragging,
    effects: [{ type: "move", extent }]
  };
}
function onMove(state, event, config) {
  if (state.phase === "pending") {
    return leavePending(state, event, config);
  }
  if (state.phase === "scrolling" && config.contentScroll) {
    return config.contentScroll.move(state, event);
  }
  if (state.phase === "dragging") {
    return drag(state, event, config);
  }
  return { state, effects: none };
}
function leavePending(state, event, config) {
  const dx = event.x - state.originX;
  const dy = event.y - state.originY;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < state.slop) {
    return { state, effects: none };
  }
  if (Math.abs(dx) > Math.abs(dy)) {
    return {
      state: initialState(state.extent, state.restingIndex),
      effects: none
    };
  }
  const scrolling = config.contentScroll?.claim(state, event, dy < 0, config);
  if (scrolling) {
    return { state: scrolling, effects: none };
  }
  const dragging = {
    ...startDragging(state, state.originY + Math.sign(dy) * state.slop),
    lastY: event.y
  };
  const extent = constrainExtent(dragging.anchorExtent + (dragging.anchorY - event.y), config);
  return {
    state: { ...dragging, extent },
    effects: [{ type: "move", extent }]
  };
}
function startDragging(state, y) {
  return {
    phase: "dragging",
    extent: state.extent,
    restingIndex: state.restingIndex,
    anchorY: y,
    anchorExtent: state.extent,
    lastY: y,
    isScrollingContent: false
  };
}
function drag(state, event, config) {
  const delta = state.lastY - event.y;
  const anchor = state.isScrollingContent ? { anchorY: state.lastY, anchorExtent: state.extent } : state;
  const fingerExtent = anchor.anchorExtent + (anchor.anchorY - event.y);
  const scrolled = config.contentScroll?.drag(state, event, delta, fingerExtent, config);
  if (scrolled) {
    return scrolled;
  }
  const extent = constrainExtent(fingerExtent, config);
  const dragging = {
    ...state,
    anchorY: anchor.anchorY,
    anchorExtent: anchor.anchorExtent,
    extent,
    lastY: event.y,
    isScrollingContent: false
  };
  return {
    state: dragging,
    effects: [{ type: "move", extent }]
  };
}
function onUp(state, event, config) {
  if (state.phase === "pending" || state.phase === "scrolling") {
    return {
      state: initialState(state.extent, state.restingIndex),
      effects: none
    };
  }
  if (state.phase !== "dragging") {
    return { state, effects: none };
  }
  const released = config.contentScroll?.release(state, event, config);
  if (released) {
    return released;
  }
  const velocity = -event.velocity * bandSlope(state.extent, config);
  const candidates = [0, ...snapExtents(config)];
  const physics = config.physics;
  const target = {
    candidates,
    rate: physics.projectionRate,
    minFlingVelocity: physics.minFlingVelocity,
    skipSnapPoints: physics.skipSnapPoints
  };
  const candidate = chooseSnapTarget({
    ...target,
    extent: state.extent,
    velocity
  });
  const release = {
    motion: { extent: state.extent, velocity },
    time: event.time,
    reason: "swipe"
  };
  if (config.dismissible) {
    if (candidate > 0) {
      return settleTo(state, config, { ...release, targetIndex: candidate - 1 });
    }
    return settleTo(state, config, {
      ...release,
      targetIndex: -1,
      outcome: { type: "dismiss", reason: "swipe" }
    });
  }
  const fingerExtent = state.anchorExtent + (state.anchorY - state.lastY);
  const wouldDismiss = chooseSnapTarget({
    ...target,
    extent: fingerExtent,
    velocity: -event.velocity
  }) === 0;
  const index = Math.max(0, candidate - 1);
  if (!wouldDismiss) {
    return settleTo(state, config, { ...release, targetIndex: index });
  }
  return settleTo(state, config, {
    ...release,
    targetIndex: 0,
    outcome: { type: "attempt-dismiss", reason: "swipe" }
  });
}
function onSettled2(state) {
  if (state.phase !== "settling") {
    return { state, effects: none };
  }
  return { state: initialState(state.to, state.targetIndex), effects: none };
}
function onRest(state, event, config) {
  if (event.extent < 1 && config.dismissible) {
    return {
      state: initialState(0, -1),
      effects: [{ type: "dismiss", reason: "swipe" }]
    };
  }
  const index = nearestIndex(snapExtents(config), event.extent);
  const effects = index === state.restingIndex ? [] : [{ type: "snap", id: config.snapPoints[index].id, reason: "swipe" }];
  return { state: initialState(event.extent, index), effects };
}
function onSnapTo(state, event, config) {
  const index = config.snapPoints.findIndex((point) => point.id === event.id);
  if (index === -1 || state.phase === "dragging") {
    return { state, effects: none };
  }
  return settleTo(state, config, {
    targetIndex: index,
    motion: currentMotion(state, event.time),
    time: event.time,
    reason: event.reason
  });
}
function onNudge(state, event, config) {
  if (state.phase !== "idle" || state.restingIndex < 0) {
    return { state, effects: none };
  }
  return settleTo(state, config, {
    targetIndex: state.restingIndex,
    motion: { extent: state.extent, velocity: -nudgeVelocity },
    time: event.time,
    reason: "imperative"
  });
}
function settleTo(state, config, options) {
  const { targetIndex, motion, time, reason } = options;
  const physics = config.physics;
  const to = targetIndex < 0 ? 0 : config.snapPoints[targetIndex].extent;
  const hasMomentum = Math.abs(motion.velocity) >= physics.minFlingVelocity;
  const dampingRatio = hasMomentum ? physics.momentumDampingRatio : physics.dampingRatio;
  const settling = {
    phase: "settling",
    extent: motion.extent,
    restingIndex: state.restingIndex,
    targetIndex,
    from: motion.extent,
    to,
    velocity: motion.velocity,
    response: physics.response,
    dampingRatio,
    startTime: time
  };
  const effects = [
    {
      type: "settle",
      from: motion.extent,
      to,
      velocity: motion.velocity,
      response: physics.response,
      dampingRatio
    }
  ];
  if (targetIndex >= 0 && targetIndex !== state.restingIndex) {
    effects.push({
      type: "snap",
      id: config.snapPoints[targetIndex].id,
      reason
    });
  }
  if (options.outcome) {
    effects.push(options.outcome);
  }
  return { state: settling, effects };
}
function constrainExtent(fingerExtent, config) {
  const largest = largestExtent(config);
  const { coefficient, dimension } = band(config);
  if (fingerExtent > largest) {
    return largest + rubberBand(fingerExtent - largest, dimension, coefficient);
  }
  if (config.dismissible) {
    return Math.max(0, fingerExtent);
  }
  const smallest = config.snapPoints[0].extent;
  if (fingerExtent < smallest) {
    return smallest - rubberBand(smallest - fingerExtent, dimension, coefficient);
  }
  return fingerExtent;
}
function unconstrainExtent(extent, config) {
  const largest = largestExtent(config);
  const { coefficient, dimension } = band(config);
  if (extent > largest) {
    return largest + rubberBandInverse(extent - largest, dimension, coefficient);
  }
  const smallest = config.snapPoints[0].extent;
  if (!config.dismissible && extent < smallest) {
    return smallest - rubberBandInverse(smallest - extent, dimension, coefficient);
  }
  return extent;
}
function band(config) {
  return {
    coefficient: config.physics.rubberBand,
    dimension: config.physics.rubberBandDimension ?? config.dimension
  };
}
function bandSlope(extent, config) {
  const { coefficient, dimension } = band(config);
  const largest = largestExtent(config);
  const smallest = config.snapPoints[0].extent;
  const overshoot = extent > largest ? extent - largest : !config.dismissible && extent < smallest ? smallest - extent : 0;
  if (overshoot <= 0) {
    return 1;
  }
  return rubberBandSlope(rubberBandInverse(overshoot, dimension, coefficient), dimension, coefficient);
}
function largestExtent(config) {
  return config.snapPoints[config.snapPoints.length - 1].extent;
}
function snapExtents(config) {
  return config.snapPoints.map((point) => point.extent);
}
var none, nudgeVelocity = 1;
var init_machine = __esm(() => {
  init_projection();
  init_rubber_band();
  init_spring();
  none = [];
});

// node_modules/@ui-sdk/core/dist/foundation/motion/content-scroll.js
var none2, contentScroll;
var init_content_scroll = __esm(() => {
  init_handoff();
  init_machine();
  none2 = [];
  contentScroll = {
    claim(state, event, towardMore, config) {
      if (!event.scroll) {
        return;
      }
      const owner = handoff({
        towardMore,
        scrollAtStart: event.scroll.atStart,
        atLargest: state.extent >= largestExtent(config) - 0.5,
        expandOnScroll: config.expandOnScroll
      });
      if (owner !== "scroll") {
        return;
      }
      return {
        phase: "scrolling",
        extent: state.extent,
        restingIndex: state.restingIndex,
        lastY: event.y
      };
    },
    move(state, event) {
      const isMovingDown = event.y > state.lastY;
      if (isMovingDown && event.scroll?.atStart) {
        return { state: startDragging(state, event.y), effects: none2 };
      }
      return { state: { ...state, lastY: event.y }, effects: none2 };
    },
    drag(state, event, delta, fingerExtent, config) {
      const scroll = event.scroll;
      if (!scroll) {
        return;
      }
      if (state.isScrollingContent && (delta > 0 ? !scroll.atEnd : !scroll.atStart)) {
        const effects2 = [{ type: "scroll", delta }];
        return { state: { ...state, lastY: event.y }, effects: effects2 };
      }
      const largest = largestExtent(config);
      if (!(delta > 0 && fingerExtent > largest && state.extent <= largest && !scroll.atEnd)) {
        return;
      }
      const effects = [
        { type: "scroll", delta: fingerExtent - largest }
      ];
      if (state.extent !== largest) {
        effects.unshift({ type: "move", extent: largest });
      }
      const scrolling = {
        ...state,
        extent: largest,
        anchorY: event.y,
        anchorExtent: largest,
        lastY: event.y,
        isScrollingContent: true
      };
      return { state: scrolling, effects };
    },
    release(state, event, config) {
      if (!state.isScrollingContent) {
        return;
      }
      const largestIndex = config.snapPoints.length - 1;
      const effects = [
        { type: "fling-scroll", velocity: -event.velocity }
      ];
      if (state.restingIndex !== largestIndex) {
        effects.push({
          type: "snap",
          id: config.snapPoints[largestIndex].id,
          reason: "swipe"
        });
      }
      return { state: initialState(state.extent, largestIndex), effects };
    }
  };
});

// node_modules/@ui-sdk/core/dist/foundation/motion/physics.js
var sheetPhysics;
var init_physics = __esm(() => {
  sheetPhysics = {
    ios: {
      response: 0.34,
      dampingRatio: 1,
      momentumDampingRatio: 0.88,
      projectionRate: 0.99,
      minFlingVelocity: 0.5,
      skipSnapPoints: true,
      rubberBand: 1.9,
      rubberBandDimension: 24,
      touchSlop: 8,
      mouseSlop: 4,
      dim: 0.2,
      velocityHorizon: 70
    }
  };
});

// node_modules/@ui-sdk/core/dist/foundation/motion/snap-points.js
function snapPointId(point) {
  return String(point);
}
function snapPointExtent(point, context) {
  if (typeof point === "number") {
    return point <= 1 ? point * context.container : point;
  }
  if (point === "content") {
    return context.content;
  }
  const amount = parseFloat(point);
  if (point.endsWith("rem")) {
    return amount * context.rootFontSize;
  }
  if (point.endsWith("%")) {
    return amount / 100 * context.container;
  }
  if (point.endsWith("px")) {
    return amount;
  }
  return NaN;
}
function resolveSnapPoints(points, context) {
  const measured = points.map((value, index) => ({
    value,
    index,
    extent: Math.min(snapPointExtent(value, context), context.content)
  })).filter((point) => point.extent > 0).sort((a, b) => a.extent - b.extent || a.index - b.index);
  const resolved = [];
  for (const point of measured) {
    const id = snapPointId(point.value);
    const previous = resolved[resolved.length - 1];
    if (previous && point.extent - previous.extent < 1) {
      previous.ids.push(id);
      if (point.index > previous.index) {
        Object.assign(previous, { id, value: point.value, index: point.index });
      }
      previous.extent = Math.max(previous.extent, point.extent);
      continue;
    }
    resolved.push({
      id,
      value: point.value,
      extent: Math.round(point.extent * 100) / 100,
      ids: [id],
      index: point.index
    });
  }
  return resolved.map(({ index, ...point }) => point);
}
function findSnapIndex(resolved, point) {
  if (point === null || point === undefined) {
    return -1;
  }
  const id = String(point);
  return resolved.findIndex((entry) => entry.ids.includes(id));
}
function isAtOrBelow(resolved, point, limit) {
  const below = findSnapIndex(resolved, limit);
  const index = findSnapIndex(resolved, point);
  return below >= 0 && index >= 0 && index <= below;
}
var init_snap_points = () => {};

// node_modules/@ui-sdk/core/dist/foundation/popups/sheet-axis.js
function resolveSide(side, el) {
  return physicalSide(side, side === "start" || side === "end" ? isRTL(el) : false);
}
function axisPoint(side, clientX, clientY, into) {
  const vertical = isVertical2(side);
  into.y = (vertical ? clientY : clientX) * towardEdge(side);
  into.x = vertical ? clientX : clientY;
  return into;
}
function translateValue(side, offset) {
  const value = `${Math.round(offset * towardEdge(side) * 100) / 100}px`;
  return isVertical2(side) ? `0 ${value}` : `${value} 0`;
}
function sizeAlong(el, side) {
  return isVertical2(side) ? el.offsetHeight : el.offsetWidth;
}
function scrollContext(target, sheet, side) {
  const area = scrollAreaAt(target, sheet, side);
  if (!area) {
    return null;
  }
  const { start, end } = scrollEdges(area, side);
  return { atStart: start, atEnd: end, area };
}
function scrollAreaAt(target, sheet, side) {
  const view = sheet.ownerDocument.defaultView;
  if (!view || !(target instanceof Element) || !sheet.contains(target)) {
    return null;
  }
  const vertical = isVertical2(side);
  for (let node = target;node && node !== sheet.parentElement; node = node.parentElement) {
    const scrollable = vertical ? node.scrollHeight > node.clientHeight + 1 : node.scrollWidth > node.clientWidth + 1;
    if (!scrollable || !(node instanceof HTMLElement)) {
      continue;
    }
    const overflow = vertical ? view.getComputedStyle(node).overflowY : view.getComputedStyle(node).overflowX;
    if (/auto|scroll/.test(overflow)) {
      return node;
    }
  }
  return null;
}
function forwardScroll(area, side) {
  if (isVertical2(side)) {
    const max2 = area.scrollHeight - area.clientHeight;
    return {
      position: side === "bottom" ? area.scrollTop : max2 - area.scrollTop,
      max: max2
    };
  }
  const max = area.scrollWidth - area.clientWidth;
  const left = Math.abs(area.scrollLeft);
  const fromLeft = isRTL(area) ? max - left : left;
  return { position: side === "right" ? fromLeft : max - fromLeft, max };
}
function scrollEdges(area, side) {
  const { position, max } = forwardScroll(area, side);
  return { start: position <= 0.5, end: position >= max - 1 };
}
function scrollForward(area, side, delta) {
  if (isVertical2(side)) {
    area.scrollTop += side === "bottom" ? delta : -delta;
  } else {
    const physical = side === "right" ? delta : -delta;
    area.scrollLeft += isRTL(area) ? -physical : physical;
  }
}
var isVertical2 = (side) => side === "bottom" || side === "top", towardEdge = (side) => side === "bottom" || side === "right" ? 1 : -1;
var init_sheet_axis = __esm(() => {
  init_env();
  init_sides();
});

// node_modules/@ui-sdk/core/dist/foundation/popups/sheet-driver.js
function afterFirstFrame(view, start) {
  view.requestAnimationFrame(() => view.requestAnimationFrame(start));
}
function closedExtentFor(side) {
  return side === "bottom" ? -toolbarBleed : -32;
}
function sampleTranslate(motion, translate) {
  const frames = [];
  for (let elapsed = 0;elapsed < motion.duration; elapsed += 1000 / 60) {
    frames.push(translate(motion.extentAt(elapsed)));
  }
  frames.push(translate(motion.extentAt(motion.duration)));
  return frames;
}
function setStyles(el, styles) {
  const restores = Object.entries(styles).map(([name, value]) => setStyle(el, name, value));
  return () => restores.forEach((restore) => restore());
}
var openHold = 1000, toolbarBleed = 120, reducedSettle = 200, reducedFade = 150;
var init_sheet_driver = __esm(() => {
  init_style();
});

// node_modules/@ui-sdk/core/dist/foundation/motion/curves.js
function dimAmount(extent, snapExtents, largestUndimmedIndex = -1) {
  const lower = largestUndimmedIndex < 0 ? 0 : snapExtents[largestUndimmedIndex];
  const upper = largestUndimmedIndex < 0 ? snapExtents[0] : snapExtents[largestUndimmedIndex + 1];
  if (upper === undefined || upper <= lower) {
    return extent > lower ? 1 : 0;
  }
  return clamp01((extent - lower) / (upper - lower));
}
function expandAmount(extent, snapExtents) {
  const largest = snapExtents[snapExtents.length - 1];
  const lower = snapExtents.length > 1 ? snapExtents[snapExtents.length - 2] : 0;
  if (largest <= lower) {
    return extent >= largest ? 1 : 0;
  }
  return clamp01((extent - lower) / (largest - lower));
}
function progressAmount(extent, snapExtents) {
  const largest = snapExtents[snapExtents.length - 1];
  return largest > 0 ? clamp01(extent / largest) : 0;
}
var clamp01 = (value) => Math.max(0, Math.min(1, value));
var init_curves = () => {};

// node_modules/@ui-sdk/core/dist/foundation/popups/sheet-effects.js
function registerVariables(doc) {
  const css = doc.defaultView?.CSS;
  if (registered2.has(doc) || !css?.registerProperty) {
    return;
  }
  registered2.add(doc);
  for (const name of variables) {
    try {
      css.registerProperty({
        name,
        syntax: "<number>",
        inherits: false,
        initialValue: "0"
      });
    } catch {}
  }
}
function prepareVariables() {
  if (typeof document !== "undefined" && !registered2.has(document)) {
    ahead(() => registerVariables(document));
  }
}
function createSheetEffects(targets) {
  registerVariables(targets.sheet.ownerDocument);
  let snapExtents = [1];
  let undimmedIndex = -1;
  let running = [];
  const seeking = /* @__PURE__ */ new Map;
  const values = { dim: 0, progress: 0, expand: 0 };
  let dimHold;
  function configure(next) {
    snapExtents = next.snapExtents.length ? next.snapExtents : [1];
    undimmedIndex = next.undimmedIndex;
  }
  function compute(extent, into = values) {
    into.dim = round2(dimAmount(extent, snapExtents, undimmedIndex));
    into.progress = round2(progressAmount(extent, snapExtents));
    into.expand = round2(expandAmount(extent, snapExtents));
    return into;
  }
  let destroyed = false;
  function apply(extent, { rest = false } = {}) {
    if (destroyed) {
      return;
    }
    stopRunning();
    compute(extent);
    writeDim(values.dim);
    writeVariables(targets.sheet, values);
    writeStack(values.progress);
    for (const outlet of targets.outlets()) {
      writeVariables(outlet.el, values);
      if (outlet.keyframes) {
        seekOutlet(outlet, values.expand, rest);
      }
    }
    if (rest) {
      targets.themeColor?.(values.dim);
    }
  }
  function writeDim(dim) {
    const backdrop = targets.backdrop();
    if (backdrop) {
      backdrop.style.opacity = String(dim);
    }
    const hold = holdDim();
    if (hold) {
      hold.currentTime = dim * 1000;
    }
  }
  function holdDim() {
    if (!targets.dimmed || dimHold) {
      return dimHold;
    }
    dimHold = targets.dimmed.animate({ opacity: [0, 1] }, { ...backdropDim, duration: 1000, fill: "both" });
    dimHold.pause();
    dimHold.currentTime = 0;
    return dimHold;
  }
  function writeStack(progress) {
    const ancestors = targets.ancestors();
    for (let depth = 0;depth < ancestors.length; depth++) {
      ancestors[depth].style.setProperty("--drawer-stack", String(depth + progress));
    }
  }
  function writeVariables(el, { dim, progress, expand }) {
    el.style.setProperty("--drawer-progress", String(progress));
    el.style.setProperty("--drawer-dim", String(dim));
    el.style.setProperty("--drawer-expand", String(expand));
  }
  function seekOutlet(outlet, amount, rest) {
    let animation = seeking.get(outlet.el);
    if (!animation) {
      animation = outlet.el.animate(asKeyframes(outlet.keyframes), {
        duration: 1000,
        fill: "both"
      });
      animation.pause();
      seeking.set(outlet.el, animation);
    }
    animation.currentTime = amount * 1000;
    if (!rest) {
      return;
    }
    animation.commitStyles?.();
    animation.cancel();
    seeking.delete(outlet.el);
  }
  function play(motion) {
    if (destroyed) {
      return;
    }
    stopRunning();
    stopSeeking();
    if (!supportsLinear()) {
      return apply(motion.type === "settle" ? motion.extentAt(motion.duration) : 0, { rest: true });
    }
    const samples = sampleCurves(motion);
    holdDim();
    const timing = motion.type === "settle" ? { duration: Math.max(1, motion.duration), fill: "both" } : { timeline: motion.timeline, fill: "both" };
    const animate = (el, keyframes, curve, pseudo) => {
      const animation = el.animate(keyframes, {
        ...timing,
        ...pseudo,
        easing: easing(curve)
      });
      if (motion.type === "settle") {
        animation.startTime = motion.startTime;
      }
      running.push(animation);
    };
    const backdrop = targets.backdrop();
    if (backdrop) {
      animate(backdrop, { opacity: [0, 1] }, samples.dim);
    }
    if (targets.dimmed) {
      animate(targets.dimmed, { opacity: [0, 1] }, samples.dim, backdropDim);
    }
    animateVariables(targets.sheet, samples, animate);
    targets.ancestors().forEach((el, depth) => animate(el, { "--drawer-stack": [depth, depth + 1] }, samples.progress));
    for (const outlet of targets.outlets()) {
      animateVariables(outlet.el, samples, animate);
      if (outlet.keyframes) {
        animate(outlet.el, asKeyframes(outlet.keyframes), samples.expand);
      }
    }
    if (motion.type !== "settle") {
      return;
    }
    const end = motion.extentAt(motion.duration);
    writeRest(end);
    const batch = running;
    if (batch[0]) {
      batch[0].onfinish = () => running === batch && stopRunning();
    }
  }
  function animateVariables(el, samples, animate) {
    animate(el, { "--drawer-progress": [0, 1] }, samples.progress);
    animate(el, { "--drawer-dim": [0, 1] }, samples.dim);
    animate(el, { "--drawer-expand": [0, 1] }, samples.expand);
  }
  function writeRest(extent) {
    const end = compute(extent, { dim: 0, progress: 0, expand: 0 });
    writeDim(end.dim);
    writeVariables(targets.sheet, end);
    writeStack(end.progress);
    for (const outlet of targets.outlets()) {
      writeVariables(outlet.el, end);
      if (!outlet.keyframes) {
        continue;
      }
      for (const [property, frames] of Object.entries(outlet.keyframes)) {
        const value = frames[end.expand >= 0.5 ? frames.length - 1 : 0];
        outlet.el.style.setProperty(cssName(property), String(value));
      }
    }
    targets.themeColor?.(end.dim);
  }
  function sampleCurves(motion) {
    const curves = {
      dim: [],
      progress: [],
      expand: []
    };
    const point = { dim: 0, progress: 0, expand: 0 };
    const count = motion.type === "settle" ? Math.max(2, Math.ceil(motion.duration / sampleStep) + 1) : 61;
    for (let index = 0;index < count; index++) {
      const at = index / (count - 1);
      const extent = motion.type === "settle" ? motion.extentAt(Math.min(motion.duration, index * sampleStep)) : motion.extentAt(at);
      compute(extent, point);
      curves.dim.push(point.dim);
      curves.progress.push(point.progress);
      curves.expand.push(point.expand);
    }
    return curves;
  }
  function sync(startTime) {
    for (const animation of running) {
      animation.startTime = startTime;
    }
  }
  function stopRunning() {
    if (!running.length) {
      return;
    }
    for (const animation of running) {
      animation.cancel();
    }
    running = [];
  }
  function stopSeeking() {
    for (const animation of seeking.values()) {
      animation.cancel();
    }
    seeking.clear();
  }
  function destroy() {
    destroyed = true;
    stopRunning();
    stopSeeking();
    targets.backdrop()?.style.removeProperty("opacity");
    dimHold?.cancel();
    for (const name of variables.slice(0, 3)) {
      targets.sheet.style.removeProperty(name);
    }
    for (const outlet of targets.outlets()) {
      for (const name of variables.slice(0, 3)) {
        outlet.el.style.removeProperty(name);
      }
      for (const property of Object.keys(outlet.keyframes ?? {})) {
        outlet.el.style.removeProperty(cssName(property));
      }
    }
  }
  return {
    configure,
    compute,
    apply,
    play,
    sync,
    follow: play,
    stop: stopRunning,
    destroy
  };
}
function easing(curve) {
  return `linear(${curve.map(round2).join(", ")})`;
}
function cssName(property) {
  return property.startsWith("--") ? property : property.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
}
var sampleStep, variables, registered2, supportsLinear = () => typeof CSS !== "undefined" && CSS.supports("animation-timing-function", "linear(0, 1)"), round2 = (value) => Math.round(value * 1e4) / 1e4, backdropDim, asKeyframes = (keyframes) => keyframes;
var init_sheet_effects = __esm(() => {
  init_curves();
  init_style();
  sampleStep = 1000 / 60;
  variables = [
    "--drawer-progress",
    "--drawer-dim",
    "--drawer-expand",
    "--drawer-stack"
  ];
  registered2 = /* @__PURE__ */ new WeakSet;
  backdropDim = { pseudoElement: "::backdrop" };
});

// node_modules/@ui-sdk/core/dist/foundation/popups/sheet-pointer.js
function createPointerDriver(options) {
  const { sheet } = options;
  const doc = sheet.ownerDocument;
  const view = doc.defaultView ?? window;
  let state = initialState(0, -1);
  let shown = 0;
  let pendingExtent = null;
  let pendingScroll = 0;
  let frame = 0;
  let animation = null;
  let fade = null;
  let closing = null;
  let coast = null;
  let area = null;
  let touch = null;
  let pointerId = null;
  let dragging = false;
  let mouseDragged = false;
  let press = null;
  let targetId = null;
  let caught = null;
  const point = { x: 0, y: 0 };
  const tracker = createVelocityTracker({
    horizon: options.config().physics.velocityHorizon
  });
  const offs = [
    on(doc, "touchstart", onTouchStart, { capture: true, passive: true }),
    on(doc, "touchmove", onTouchMove, { capture: true, passive: false }),
    on(doc, "touchend", onTouchEnd, { capture: true, passive: true }),
    on(doc, "touchcancel", onTouchEnd, { capture: true, passive: true }),
    on(sheet, "pointerdown", onPointerDown)
  ];
  let destroyed = false;
  function writeTranslate(extent) {
    if (destroyed) {
      return;
    }
    sheet.style.translate = translateValue(options.side(), options.size() - extent);
    shown = extent;
  }
  function dispatch(event, source) {
    if (destroyed) {
      return;
    }
    const result = next(state, event, options.config());
    state = result.state;
    const time = "time" in event ? event.time : performance.now();
    for (const effect of result.effects) {
      run(effect, time, source);
    }
    const isDragging = state.phase === "dragging";
    if (isDragging === dragging) {
      return;
    }
    dragging = isDragging;
    options.onDragChange(dragging);
  }
  function run(effect, time, source) {
    switch (effect.type) {
      case "move":
        if (animation) {
          stopAnimation();
          writeTranslate(effect.extent);
          options.onFrame(effect.extent);
        } else {
          pendingExtent = effect.extent;
          schedule();
        }
        return;
      case "settle":
        return startSettle(effect, time);
      case "scroll":
        pendingScroll += effect.delta;
        return schedule();
      case "fling-scroll":
        if (area) {
          coast = {
            velocity: effect.velocity,
            startTime: time,
            startScroll: 0,
            area
          };
        }
        return schedule();
      case "snap":
        targetId = effect.id;
        return options.onSnap(effect.id, effect.reason, source);
      case "dismiss":
        if (effect.reason !== "swipe") {
          return;
        }
        closing = "swipe";
        return options.onDismiss(source);
      case "attempt-dismiss":
        return options.onDismissAttempt(source);
    }
  }
  function startSettle(effect, startTime) {
    stopAnimation();
    pendingExtent = null;
    const closed = options.closedExtent();
    const from = effect.from <= 0 ? closed : effect.from;
    const to = effect.to <= 0 ? closed : effect.to;
    const isFade = options.reducedMotion() && (from === closed || to === closed);
    const motion = options.reducedMotion() ? reducedMotion(from, to, isFade) : springMotion(from, to, effect);
    writeTranslate(isFade ? Math.max(to, 0) : to);
    if (Math.abs(to - from) < 0.5 && effect.velocity === 0 || motion.duration === 0) {
      return finishSettle();
    }
    const size = options.size();
    const side = options.side();
    animation = isFade ? sheet.animate({ opacity: from === closed ? [0, 1] : [1, 0] }, { duration: motion.duration, fill: "both" }) : Math.abs(to - from) < 1 || !supportsLinear() ? sheet.animate({
      translate: sampleTranslate(motion, (extent) => translateValue(side, size - extent))
    }, { duration: motion.duration, fill: "backwards" }) : sheet.animate({
      translate: [
        translateValue(side, size - from),
        translateValue(side, size - to)
      ]
    }, {
      duration: motion.duration,
      easing: motion.easing,
      fill: "backwards"
    });
    if (isFade) {
      fade = animation;
    }
    const running = animation;
    animation.onfinish = () => {
      if (animation === running) {
        finishSettle();
      }
    };
    animation.startTime = startTime;
    options.onMotion({
      type: "settle",
      extentAt: motion.extentAt,
      startTime,
      duration: motion.duration
    });
  }
  function springMotion(from, to, effect) {
    const solver = solveSpring(effect.response, effect.dampingRatio, from - to, effect.velocity);
    const duration = settleTime(solver);
    return {
      duration,
      easing: springLinearEasing(solver, from, to, duration),
      extentAt: (elapsed) => to + solver.position(elapsed)
    };
  }
  function reducedMotion(from, to, isFade) {
    const duration = isFade ? reducedFade : reducedSettle;
    const ease = (t) => 1 - (1 - t) ** 3;
    return {
      duration,
      easing: "cubic-bezier(0.33, 1, 0.68, 1)",
      extentAt: (elapsed) => from + (to - from) * ease(Math.min(1, elapsed / duration))
    };
  }
  function stopAnimation() {
    animation?.cancel();
    animation = null;
    if (fade) {
      fade.cancel();
      fade = null;
    }
  }
  function finishSettle() {
    stopAnimation();
    dispatch({ type: "settled" });
    if (state.phase !== "idle") {
      return;
    }
    if (state.restingIndex < 0) {
      closing = null;
      targetId = null;
      return options.onRest(null);
    }
    targetId = options.config().snapPoints[state.restingIndex].id;
    options.onRest(targetId);
  }
  function schedule() {
    frame ||= view.requestAnimationFrame(flush);
  }
  function flush(now) {
    frame = 0;
    if (pendingScroll && area) {
      scrollForward(area, options.side(), pendingScroll);
      pendingScroll = 0;
    }
    if (coast) {
      stepCoast(now);
    }
    if (pendingExtent === null) {
      return;
    }
    writeTranslate(pendingExtent);
    pendingExtent = null;
    options.onFrame(shown);
  }
  function stepCoast(now) {
    if (!coast) {
      return;
    }
    const elapsed = Math.max(0, now - coast.startTime);
    const travelled = coast.velocity * (contentDecelerationRate ** elapsed - 1) / Math.log(contentDecelerationRate);
    scrollForward(coast.area, options.side(), travelled - coast.startScroll);
    coast.startScroll = travelled;
    if (Math.abs(coast.velocity * contentDecelerationRate ** elapsed) < 0.01) {
      coast = null;
    } else {
      schedule();
    }
  }
  function isIgnored(target) {
    return target instanceof Element && target.closest(ignoredTargets) !== null;
  }
  function scroll(target) {
    const context = scrollContext(target, sheet, options.side());
    area = context?.area ?? null;
    return context && { atStart: context.atStart, atEnd: context.atEnd };
  }
  function onTouchStart(event) {
    const taken = press !== null && isDragPress(press);
    press = null;
    if (touch || event.touches.length > 1 || closing || taken) {
      return;
    }
    if (!options.owns(event.target) || isIgnored(event.target)) {
      return;
    }
    const first = event.changedTouches[0];
    touch = {
      id: first.identifier,
      originX: first.clientX,
      originY: first.clientY
    };
    coast = null;
    tracker.reset();
    axisPoint(options.side(), first.clientX, first.clientY, point);
    tracker.add(event.timeStamp, point.y);
    dispatch({
      type: "down",
      time: event.timeStamp,
      x: point.x,
      y: point.y,
      pointer: "touch"
    }, event);
  }
  function onTouchMove(event) {
    const current = findTouch(event.changedTouches);
    if (!current) {
      return;
    }
    axisPoint(options.side(), current.clientX, current.clientY, point);
    tracker.add(event.timeStamp, point.y);
    const wasDragging = state.phase === "dragging";
    const context = scroll(event.target);
    dispatch({
      type: "move",
      time: event.timeStamp,
      x: point.x,
      y: point.y,
      scroll: context
    }, event);
    if (state.phase === "pending") {
      return claimEarly(event, current, context);
    }
    if (state.phase !== "dragging") {
      return;
    }
    if (event.cancelable) {
      event.preventDefault();
    } else if (!wasDragging && area) {
      area.style.overscrollBehavior = "none";
    }
  }
  function claimEarly(event, current, context) {
    if (!event.cancelable || !touch) {
      return;
    }
    const origin = axisPoint(options.side(), touch.originX, touch.originY, {
      x: 0,
      y: 0
    });
    if (Math.abs(point.y - origin.y) < Math.abs(point.x - origin.x)) {
      return;
    }
    const largest = options.config().snapPoints.at(-1)?.extent ?? 0;
    const owner = context ? handoff({
      towardMore: point.y < origin.y,
      scrollAtStart: context.atStart,
      atLargest: shown >= largest - 0.5,
      expandOnScroll: options.config().expandOnScroll
    }) : "sheet";
    if (owner === "sheet") {
      event.preventDefault();
    }
  }
  function onTouchEnd(event) {
    if (!findTouch(event.changedTouches)) {
      return;
    }
    touch = null;
    if (area) {
      area.style.removeProperty("overscroll-behavior");
    }
    const velocity = event.type === "touchcancel" ? 0 : tracker.velocity(event.timeStamp);
    dispatch({ type: "up", time: event.timeStamp, velocity }, event);
  }
  function findTouch(touches) {
    if (!touch) {
      return null;
    }
    for (let index = 0;index < touches.length; index++) {
      if (touches[index].identifier === touch.id) {
        return touches[index];
      }
    }
    return null;
  }
  function onPointerDown(event) {
    press = event;
    if (event.pointerType === "touch" || event.button !== 0 || pointerId !== null || closing) {
      return;
    }
    const target = event.target;
    if (!options.owns(target) || isIgnored(target) || !(target instanceof Element) || !options.canMouseDrag(target)) {
      return;
    }
    pointerId = event.pointerId;
    mouseDragged = false;
    caught = state.phase === "settling" && state.targetIndex >= 0 ? targetId : null;
    coast = null;
    tracker.reset();
    axisPoint(options.side(), event.clientX, event.clientY, point);
    tracker.add(event.timeStamp, point.y);
    offPointer = [
      on(doc, "pointermove", onPointerMove, { capture: true }),
      on(doc, "pointerup", onPointerUp, { capture: true }),
      on(doc, "pointercancel", onPointerUp, { capture: true })
    ];
    const pointer = event.pointerType === "pen" ? "pen" : "mouse";
    dispatch({ type: "down", time: event.timeStamp, x: point.x, y: point.y, pointer }, event);
  }
  let offPointer = [];
  function onPointerMove(event) {
    if (event.pointerId !== pointerId) {
      return;
    }
    if (press && isDragPress(press)) {
      return release(event, 0, caught);
    }
    const coalesced = event.getCoalescedEvents?.();
    for (const sample of coalesced?.length ? coalesced : [event]) {
      tracker.add(sample.timeStamp, axisPoint(options.side(), sample.clientX, sample.clientY, point).y);
    }
    axisPoint(options.side(), event.clientX, event.clientY, point);
    dispatch({
      type: "move",
      time: event.timeStamp,
      x: point.x,
      y: point.y,
      scroll: scroll(event.target)
    }, event);
    if (state.phase !== "dragging" || mouseDragged) {
      return;
    }
    mouseDragged = true;
    doc.getSelection()?.removeAllRanges();
    sheet.style.userSelect = "none";
    try {
      sheet.setPointerCapture(event.pointerId);
    } catch {}
  }
  function onPointerUp(event) {
    if (event.pointerId !== pointerId) {
      return;
    }
    if (press && isDragPress(press)) {
      return release(event, 0, caught);
    }
    release(event, event.type === "pointercancel" ? 0 : tracker.velocity(event.timeStamp));
  }
  function release(event, velocity, resume = null) {
    pointerId = null;
    press = null;
    offPointer.forEach((off) => off());
    offPointer = [];
    sheet.style.removeProperty("user-select");
    const time = event.timeStamp;
    const index = options.config().snapPoints.findIndex((point2) => point2.id === resume);
    if (resume !== null && index >= 0) {
      state = initialState(state.extent, index);
      dispatch({ type: "snap-to", time, id: resume, reason: "imperative" });
    } else {
      dispatch({ type: "up", time, velocity }, event);
    }
    if (mouseDragged) {
      swallowNextClick(doc);
    }
  }
  return {
    open(id, animate) {
      closing = null;
      targetId = id;
      stopAnimation();
      const index = options.config().snapPoints.findIndex((point2) => point2.id === id);
      if (!animate && index >= 0) {
        state = initialState(options.config().snapPoints[index].extent, index);
        writeTranslate(state.extent);
        return options.onRest(id);
      }
      state = initialState(0, -1);
      writeTranslate(options.closedExtent());
      dispatch({
        type: "snap-to",
        time: performance.now() + openHold,
        id,
        reason: "imperative"
      });
      const opening = animation;
      if (!opening) {
        return;
      }
      afterFirstFrame(view, (frameTime) => {
        if (animation !== opening || state.phase !== "settling") {
          return;
        }
        opening.startTime = frameTime;
        state = { ...state, startTime: frameTime };
        options.onMotionStart(frameTime);
      });
    },
    close() {
      const wasClosing = closing;
      closing = "close";
      if (!wasClosing) {
        dispatch({ type: "close", time: performance.now() });
      }
    },
    snapTo(id, reason) {
      if (closing === "close") {
        return;
      }
      closing = null;
      dispatch({ type: "snap-to", time: performance.now(), id, reason });
      if (state.phase === "settling") {
        targetId = options.config().snapPoints[state.targetIndex]?.id ?? targetId;
      }
    },
    nudge() {
      if (!closing && !options.reducedMotion()) {
        dispatch({ type: "nudge", time: performance.now() });
      }
    },
    relayout(immediate, fallback) {
      const points = options.config().snapPoints;
      if (closing || targetId === null || state.phase === "dragging" || state.phase === "pending") {
        return writeTranslate(shown);
      }
      const kept = points.findIndex((point2) => point2.id === targetId);
      const wanted = points.findIndex((point2) => point2.id === fallback);
      const index = kept >= 0 ? kept : wanted >= 0 ? wanted : nearestIndex(points.map((point2) => point2.extent), shown);
      const { id, extent } = points[index];
      if (state.phase === "idle") {
        const from = Math.min(shown, options.size());
        state = initialState(from, kept);
        if (immediate || Math.abs(extent - from) < 0.5) {
          state = initialState(extent, index);
          writeTranslate(extent);
          if (!immediate && id === targetId) {
            options.onFrame(extent);
            return;
          }
          if (id !== targetId) {
            run({ type: "snap", id, reason: "content-resize" }, performance.now());
          }
          return options.onRest(id);
        }
      }
      dispatch({
        type: "snap-to",
        time: performance.now(),
        id,
        reason: "content-resize"
      });
    },
    target: () => closing ? null : targetId,
    isMoving: () => state.phase !== "idle",
    destroy() {
      destroyed = true;
      stopAnimation();
      if (frame) {
        view.cancelAnimationFrame(frame);
      }
      offs.forEach((off) => off());
      offPointer.forEach((off) => off());
      if (dragging) {
        options.onDragChange(false);
      }
      for (const property of ["translate", "user-select", "opacity"]) {
        sheet.style.removeProperty(property);
      }
    }
  };
}
var contentDecelerationRate = 0.998, ignoredTargets = 'input, textarea, select, [contenteditable]:not([contenteditable="false"]), [data-drawer-no-drag]';
var init_sheet_pointer = __esm(() => {
  init_handoff();
  init_machine();
  init_projection();
  init_spring();
  init_velocity();
  init_events();
  init_pointer();
  init_sheet_axis();
  init_sheet_driver();
  init_sheet_effects();
});

// node_modules/@ui-sdk/core/dist/foundation/popups/sheet-scroll-snap.js
function createScrollSnapDriver(options) {
  const { sheet, host } = options;
  const doc = sheet.ownerDocument;
  const view = doc.defaultView ?? window;
  let state = initialState(0, -1);
  let extentAtTop = 0;
  let markers = [];
  let flip = null;
  let touching = false;
  let restMissed = false;
  let dragging = false;
  let closing = null;
  let stopScroll;
  let restTimer = 0;
  let frame = 0;
  let targetId = null;
  const scrollAreas = /* @__PURE__ */ new Map;
  const restoreChaining = /* @__PURE__ */ new Map;
  let caught = null;
  const restoreHost = setStyles(host, {
    inset: `0 0 calc(var(--keyboard-inset, 0px) - ${toolbarBleed}px) 0`,
    display: "block",
    "overflow-y": "scroll",
    "overflow-x": "hidden",
    "scroll-snap-type": "y mandatory",
    "scrollbar-width": "none",
    "overscroll-behavior": "contain",
    "pointer-events": "auto"
  });
  const restoreSheet = setStyles(sheet, {
    position: "absolute",
    left: "0",
    right: "0"
  });
  const supportsScrollEnd = "onscrollend" in host;
  const Timeline = view.ScrollTimeline;
  const offs = [
    on(host, "scroll", onScroll, { passive: true }),
    ...supportsScrollEnd ? [on(host, "scrollend", onRest)] : [],
    on(host, "touchstart", () => {
      touching = true;
      restMissed = false;
      if (flip && !closing) {
        catchFlip();
      }
    }, { passive: true }),
    on(host, "touchend", onTouchEnd, { passive: true }),
    on(host, "touchcancel", onTouchEnd, { passive: true })
  ];
  const hiddenBelow = isIOS() ? 1 : toolbarBleed + 1;
  const visibility = new IntersectionObserver(onVisibility, {
    root: host,
    rootMargin: `0px 0px -${hiddenBelow}px 0px`,
    threshold: 0
  });
  visibility.observe(sheet);
  const container = () => options.config().dimension;
  const largestExtent = () => options.config().snapPoints.at(-1)?.extent ?? 0;
  const maxScroll = () => largestExtent() + overscrollRoom - extentAtTop;
  const scrollExtent = () => Math.min(host.scrollTop + extentAtTop, largestExtent());
  function layout() {
    const config = options.config();
    extentAtTop = config.dismissible ? -toolbarBleed : config.snapPoints[0].extent;
    sheet.style.top = `${container() - extentAtTop}px`;
    for (const marker2 of markers) {
      marker2.remove();
    }
    const extents = config.snapPoints.map((point) => point.extent);
    const targets = config.dismissible ? [extentAtTop, ...extents] : extents;
    markers = targets.map((extent) => marker(extent - extentAtTop, "start"));
    markers.push(marker(maxScroll() + host.clientHeight - 1, "none"));
    host.append(...markers);
    for (const area of scrollAreas.keys()) {
      if (!sheet.contains(area)) {
        scrollAreas.delete(area);
        restoreChaining.delete(area);
      }
    }
    for (const area of findScrollAreas(sheet)) {
      if (!scrollAreas.has(area)) {
        scrollAreas.set(area, [
          area.style.getPropertyValue("overflow-y"),
          area.style.getPropertyPriority("overflow-y")
        ]);
      }
      if (!restoreChaining.has(area) && !inNestedLayer(area, sheet)) {
        restoreChaining.set(area, setStyle(area, "overscroll-behavior", "auto"));
      }
    }
  }
  function marker(top, align) {
    const el = doc.createElement("div");
    el.setAttribute("aria-hidden", "true");
    el.style.cssText = `position:absolute;left:0;width:1px;height:1px;top:${top}px;scroll-snap-align:${align};pointer-events:none`;
    return el;
  }
  function onScroll() {
    if (flip || closing) {
      return;
    }
    if (caught && touching && Math.abs(host.scrollTop - caught.offsetTop) > 1) {
      releaseCatch();
    }
    if (touching && !dragging) {
      setDragging(true);
    }
    if (!Timeline) {
      frame ||= view.requestAnimationFrame(followScroll);
    }
    view.clearTimeout(restTimer);
    if (!supportsScrollEnd && !touching) {
      restTimer = view.setTimeout(onRest, restTimeout);
    }
  }
  function followScroll() {
    frame = 0;
    options.onFrame(scrollExtent());
  }
  function onTouchEnd() {
    touching = false;
    setDragging(false);
    if (caught) {
      releaseCatch();
      const points = options.config().snapPoints;
      const index = nearestIndex(points.map((point) => point.extent), scrollExtent());
      return moveTo(points[index].id, "swipe");
    }
    if (!options.config().dismissible && host.scrollTop < -2) {
      options.onDismissAttempt();
    }
    if (restMissed || !supportsScrollEnd) {
      restTimer = view.setTimeout(onRest, restTimeout);
    }
    restMissed = false;
  }
  function setDragging(value) {
    if (dragging === value) {
      return;
    }
    dragging = value;
    options.onDragChange(value);
  }
  function onRest() {
    if (touching) {
      restMissed = true;
      return;
    }
    if (flip || closing) {
      return;
    }
    const config = options.config();
    if (config.dismissible && targetId !== null && host.scrollTop + extentAtTop <= closedSlack - toolbarBleed) {
      return dismiss();
    }
    const result = next(state, { type: "rest", extent: scrollExtent() }, config);
    state = result.state;
    for (const effect of result.effects) {
      if (effect.type === "snap") {
        targetId = effect.id;
        options.onSnap(effect.id, effect.reason);
      }
    }
    if (state.restingIndex >= 0) {
      settle(config.snapPoints[state.restingIndex].id);
    }
  }
  function onVisibility(entries) {
    const entry = entries[entries.length - 1];
    if (entry.isIntersecting || flip || closing || targetId === null || !options.config().dismissible) {
      return;
    }
    dismiss();
  }
  function dismiss() {
    closing = "swipe";
    targetId = null;
    options.onDismiss();
  }
  function catchFlip() {
    if (!flip) {
      return;
    }
    const scroll = Math.max(0, flip.extentAt(performance.now() - flip.startTime) - extentAtTop);
    stopFlip();
    caught = marker(scroll, "start");
    host.append(caught);
    host.scrollTop = scroll;
    followScroll();
    trackScroll();
  }
  function releaseCatch() {
    caught?.remove();
    caught = null;
  }
  function animateTo(target, from, startTime, onFinish) {
    stopFlip();
    const physics = options.config().physics;
    const solver = solveSpring(physics.response, physics.dampingRatio, from - target, 0);
    const duration = Math.max(1, settleTime(solver));
    const scrolled = Math.max(extentAtTop, target);
    host.scrollTop = scrolled - extentAtTop;
    const extentAt = (elapsed) => target + solver.position(Math.max(0, elapsed));
    const still = Math.abs(target - from) < 0.5;
    const sampled = !still && !supportsLinear();
    const animation = sheet.animate({
      translate: sampled ? sampleTranslate({ duration, extentAt }, (extent) => `0 ${scrolled - extent}px`) : [`0 ${scrolled - from}px`, `0 ${scrolled - target}px`]
    }, {
      duration,
      easing: still || sampled ? "linear" : springLinearEasing(solver, from, target, duration),
      fill: "both"
    });
    animation.startTime = startTime;
    flip = { animation, to: target, extentAt, startTime };
    options.onMotion({ type: "settle", extentAt, startTime, duration });
    animation.onfinish = () => {
      if (flip?.animation !== animation) {
        return;
      }
      flip = null;
      onFinish();
      animation.cancel();
      if (isIOS()) {
        const { minHeight } = sheet.style;
        sheet.style.minHeight = `${sheet.offsetHeight + 1}px`;
        host.scrollHeight;
        sheet.style.minHeight = minHeight;
      }
    };
  }
  function stopFlip() {
    flip?.animation.cancel();
    flip = null;
  }
  function settle(id) {
    const config = options.config();
    const index = config.snapPoints.findIndex((point) => point.id === id);
    state = initialState(config.snapPoints[index].extent, index);
    targetId = id;
    host.style.pointerEvents = options.isInteractive(id) ? "none" : "auto";
    const atLargest = index === config.snapPoints.length - 1;
    for (const [area, [value, priority]] of scrollAreas) {
      if (atLargest) {
        area.style.setProperty("overflow-y", value, priority);
      } else {
        area.style.overflowY = "hidden";
      }
    }
    options.onRest(id);
    trackScroll();
  }
  function trackScroll() {
    if (!Timeline) {
      return;
    }
    const max = maxScroll();
    const timeline = new Timeline({ source: host, axis: "block" });
    options.onMotion({
      type: "timeline",
      timeline,
      extentAt: (progress) => Math.min(largestExtent(), progress * max + extentAtTop)
    });
  }
  function moveTo(id, reason) {
    const point = options.config().snapPoints.find((entry) => entry.id === id);
    if (!point || closing === "close") {
      return;
    }
    closing = null;
    if (id !== targetId) {
      targetId = id;
      options.onSnap(id, reason);
    }
    const from = flip ? flip.extentAt(performance.now() - flip.startTime) : scrollExtent();
    animateTo(point.extent, from, performance.now(), () => settle(id));
  }
  return {
    open(id, animate) {
      closing = null;
      stopScroll?.();
      targetId = id;
      layout();
      const point = options.config().snapPoints.find((entry) => entry.id === id);
      if (!point) {
        return;
      }
      if (!animate) {
        host.scrollTop = point.extent - extentAtTop;
        return settle(id);
      }
      animateTo(point.extent, -toolbarBleed, performance.now() + openHold, () => settle(id));
      const opening = flip;
      afterFirstFrame(view, (frameTime) => {
        if (!opening || flip !== opening) {
          return;
        }
        opening.animation.startTime = frameTime;
        opening.startTime = frameTime;
        options.onMotionStart(frameTime);
      });
    },
    close() {
      const wasClosing = closing;
      closing = "close";
      if (wasClosing) {
        return;
      }
      targetId = null;
      stopScroll = setStyle(host, "overflow-y", "hidden");
      const from = flip ? flip.extentAt(performance.now() - flip.startTime) : scrollExtent();
      animateTo(-toolbarBleed, from, performance.now(), () => options.onRest(null));
    },
    snapTo: moveTo,
    nudge() {
      if (closing || options.reducedMotion() || targetId === null) {
        return;
      }
      const point = options.config().snapPoints.find((entry) => entry.id === targetId);
      if (point) {
        animateTo(point.extent, point.extent - 20, performance.now(), () => settle(point.id));
      }
    },
    relayout(_immediate, fallback) {
      if (closing || touching) {
        return;
      }
      const points = options.config().snapPoints;
      const kept = points.findIndex((point2) => point2.id === targetId);
      const wanted = points.findIndex((point2) => point2.id === fallback);
      const index = kept >= 0 ? kept : wanted >= 0 ? wanted : nearestIndex(points.map((point2) => point2.extent), scrollExtent());
      const top = extentAtTop;
      layout();
      const point = points[index];
      if (point.id !== targetId) {
        targetId = point.id;
        options.onSnap(point.id, "content-resize");
      }
      if (flip) {
        const moving = flip;
        const now = performance.now();
        if (moving.to !== point.extent || extentAtTop !== top) {
          animateTo(point.extent, moving.extentAt(now - moving.startTime), Math.max(now, moving.startTime), () => settle(point.id));
          flip = Object.assign(moving, flip);
        }
        return;
      }
      host.scrollTop = point.extent - extentAtTop;
      settle(point.id);
    },
    target: () => closing ? null : targetId,
    isMoving: () => !!flip || dragging,
    destroy() {
      stopFlip();
      releaseCatch();
      view.clearTimeout(restTimer);
      if (frame) {
        view.cancelAnimationFrame(frame);
      }
      visibility.disconnect();
      offs.forEach((off) => off());
      for (const marker2 of markers) {
        marker2.remove();
      }
      for (const [area, [value, priority]] of scrollAreas) {
        area.style.setProperty("overflow-y", value, priority);
      }
      restoreChaining.forEach((restore) => restore());
      if (dragging) {
        options.onDragChange(false);
      }
      sheet.style.removeProperty("top");
      stopScroll?.();
      restoreSheet();
      restoreHost();
    }
  };
}
function inNestedLayer(el, sheet) {
  const layer = el.closest("[popover]");
  return !!layer && layer !== sheet && sheet.contains(layer);
}
function findScrollAreas(sheet) {
  const view = sheet.ownerDocument.defaultView ?? window;
  return Array.from(sheet.querySelectorAll("*")).filter((el) => /auto|scroll/.test(view.getComputedStyle(el).overflowY));
}
var restTimeout = 120, overscrollRoom = 24, closedSlack = 2;
var init_sheet_scroll_snap = __esm(() => {
  init_machine();
  init_projection();
  init_spring();
  init_events();
  init_env();
  init_style();
  init_sheet_driver();
  init_sheet_effects();
});

// node_modules/@ui-sdk/core/dist/foundation/popups/theme-color.js
function channels(color) {
  const match = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/.exec(color);
  return match ? [match[1], match[2], match[3]].map(Number) : null;
}
function dimThemeColor(doc, alpha) {
  const metas = Array.from(doc.querySelectorAll('meta[name="theme-color"]'));
  const originals = metas.map((meta) => meta.content);
  const bases = originals.map((color) => channels(resolveColor(doc, color)));
  let written = -1;
  function write(dim) {
    const shade = Math.round(dim * alpha * 100) / 100;
    if (shade === written) {
      return;
    }
    written = shade;
    metas.forEach((meta, index) => {
      const base = bases[index];
      if (!base) {
        return;
      }
      meta.content = shade ? `rgb(${base.map((channel) => Math.round(channel * (1 - shade))).join(" ")})` : originals[index];
    });
  }
  function restore() {
    metas.forEach((meta, index) => meta.content = originals[index]);
    written = -1;
  }
  return { write, restore };
}
function resolveColor(doc, color) {
  const probe = doc.createElement("span");
  probe.style.color = color;
  probe.style.display = "none";
  doc.body.append(probe);
  const resolved = doc.defaultView?.getComputedStyle(probe).color ?? color;
  probe.remove();
  return resolved;
}
var init_theme_color = () => {};

// node_modules/@ui-sdk/core/dist/foundation/popups/sheet.js
function withDefaults(options) {
  return {
    side: () => "bottom",
    snapPoints: () => ["content"],
    snapPoint: () => null,
    dismissible: () => true,
    modalAbove: () => {
      return;
    },
    driver: () => "auto",
    expandOnScroll: () => true,
    physics: () => {
      return;
    },
    backdrop: () => {
      return;
    },
    hostBackdrop: false,
    outlets: () => [],
    parent: () => {
      return;
    },
    themeColor: () => false,
    preventEdgeSwipe: () => false,
    canMouseDrag: isDragSurface,
    onSnap: none3,
    onRest: none3,
    onDismissAttempt: none3,
    onDragChange: none3,
    onLayout: none3,
    ...withoutUndefined(options)
  };
}
function withoutUndefined(object) {
  return Object.fromEntries(Object.entries(object).filter(([, value]) => value !== undefined));
}
function parentSheet(layer) {
  for (let up = layer.parent;up; up = up.parent) {
    const sheet = sheetLayers.get(up);
    if (sheet) {
      return sheet;
    }
  }
}
function sheetAt(target) {
  for (let node = target instanceof Element ? target : null;node; ) {
    if (sheets.has(node)) {
      return node;
    }
    const root = node.getRootNode();
    node = node.parentElement ?? (root instanceof ShadowRoot ? root.host : null);
  }
  return null;
}
function inNestedLayer2(field, sheet) {
  const layer = field.closest("[popover]");
  return !!layer && layer !== sheet && sheet.contains(layer);
}
function usesScrollSnap(view, options) {
  const driver = options.driver();
  if (driver !== "auto") {
    return driver === "scroll-snap";
  }
  return options.modalAbove() === undefined && options.expandOnScroll() && !!view.matchMedia?.("(hover: none) and (pointer: coarse)").matches;
}
function attachSheet(el, input) {
  const options = withDefaults(input);
  const { host } = options;
  const doc = el.ownerDocument;
  const view = doc.defaultView ?? window;
  const reducedMotion = view.matchMedia?.("(prefers-reduced-motion: reduce)");
  let side = resolveSide(options.side(), el);
  let resolved = [];
  let size = 0;
  let physicsSource;
  let physics = sheetPhysics.ios;
  let theme;
  let restoreBackdrop;
  const config = {
    snapPoints: [],
    dimension: 0,
    dismissible: true,
    expandOnScroll: true,
    physics,
    contentScroll
  };
  const scrollSnap = side === "bottom" && usesScrollSnap(view, options);
  sheets.add(el);
  let atEnd = endOf(host, side, el);
  const restoreStyles = [
    styleHost(host, side, atEnd),
    styleSheet(el, scrollSnap)
  ];
  let ancestors = [];
  const effects = createSheetEffects({
    sheet: el,
    backdrop: options.backdrop,
    dimmed: options.hostBackdrop ? host : undefined,
    outlets: options.outlets,
    ancestors: () => ancestors,
    themeColor: (dim) => theme?.write(dim)
  });
  function readConfig() {
    const source = options.physics();
    if (source !== physicsSource) {
      physicsSource = source;
      physics = source ? { ...sheetPhysics.ios, ...source } : sheetPhysics.ios;
    }
    config.physics = physics;
    config.dismissible = options.dismissible();
    config.expandOnScroll = options.expandOnScroll();
    return config;
  }
  let measured = false;
  function measure() {
    measured = true;
    const nextSide = resolveSide(options.side(), el);
    const nextAtEnd = endOf(host, nextSide, el);
    if (nextSide !== side || nextAtEnd !== atEnd) {
      side = nextSide;
      atEnd = nextAtEnd;
      restoreStyles[0]();
      restoreStyles[0] = styleHost(host, side, atEnd);
    }
    const height = host.clientHeight - (scrollSnap ? toolbarBleed : 0);
    const width = host.clientWidth;
    const container = isVertical2(side) ? height : width;
    el.style.setProperty("--available-height", `${height}px`);
    el.style.setProperty("--available-width", `${width}px`);
    viewportHeight ??= view.visualViewport?.height;
    size = sizeAlong(el, side);
    const rootFontSize = parseFloat(view.getComputedStyle(doc.documentElement).fontSize) || 16;
    const next = resolveSnapPoints(options.snapPoints(), {
      container,
      content: size,
      rootFontSize
    });
    if (!next.length) {
      next.push({
        id: "content",
        value: "content",
        extent: size,
        ids: ["content"]
      });
    }
    const changed = container !== config.dimension || next.length !== resolved.length || next.some((point, index) => point.id !== resolved[index].id || Math.abs(point.extent - resolved[index].extent) >= 0.5);
    resolved = next;
    config.dimension = container;
    config.snapPoints = resolved.map(({ id, extent }) => ({ id, extent }));
    effects.configure({
      snapExtents: config.snapPoints.map((point) => point.extent),
      undimmedIndex: findSnapIndex(resolved, options.modalAbove())
    });
    if (changed) {
      reportLayout();
    }
    return changed;
  }
  let destroyed = false;
  const valueOf = (id) => id === null ? null : resolved.find((point) => point.id === id)?.value ?? null;
  const driverOptions = {
    sheet: el,
    host,
    side: () => side,
    config: readConfig,
    size: () => size,
    closedExtent: () => closedExtentFor(side),
    reducedMotion: () => !!reducedMotion?.matches,
    owns: (target) => sheetAt(target) === el,
    canMouseDrag: options.canMouseDrag,
    onSnap: (id, reason, event) => {
      const value = valueOf(id);
      if (value !== null) {
        options.onSnap(value, reason, event);
      }
    },
    onRest(id) {
      if (destroyed) {
        return;
      }
      const point = resolved.find((entry) => entry.id === id);
      effects.apply(point?.extent ?? closedExtentFor(side), { rest: true });
      options.onRest(valueOf(id));
      if (revealAtRest && id !== null) {
        revealFocused();
      }
      revealAtRest = false;
    },
    onDismiss: options.onDismiss,
    onDismissAttempt: options.onDismissAttempt,
    onDragChange: options.onDragChange,
    isInteractive: (id) => sheet.isInteractiveAt(valueOf(id)),
    onFrame: (extent) => destroyed || effects.apply(extent),
    onMotion: (motion) => destroyed || effects.play(motion),
    onMotionStart: (startTime) => destroyed || effects.sync(startTime)
  };
  let attaching = true;
  function reportLayout() {
    if (!attaching) {
      return options.onLayout({ side, snapPoints: resolved });
    }
    queueMicrotask(() => destroyed || options.onLayout({ side, snapPoints: resolved }));
  }
  readConfig();
  const driver = scrollSnap ? createScrollSnapDriver(driverOptions) : createPointerDriver(driverOptions);
  el.setAttribute("data-driver", scrollSnap ? "scroll-snap" : "pointer");
  attaching = false;
  const observer = new ResizeObserver(() => {
    relayout(false);
  });
  observer.observe(el);
  observer.observe(host);
  let keyboardFrom = 0;
  let viewportHeight;
  let keyboardSlide = null;
  const offKeyboard = trackKeyboard(host, {
    before: () => keyboardFrom = el.getBoundingClientRect().top,
    after: followKeyboard
  });
  const offs = [
    offKeyboard,
    ...options.preventEdgeSwipe() ? [
      on(doc, "touchstart", preventEdgeSwipe, {
        capture: true,
        passive: false
      })
    ] : [],
    ...isIOS() ? [
      on(doc, "touchend", focusWithoutScrolling, {
        capture: true,
        passive: false
      })
    ] : [],
    on(el, "focusin", revealWhenStill)
  ];
  function followKeyboard() {
    relayout(true);
    revealFocused();
    const height = view.visualViewport?.height;
    if (height === viewportHeight) {
      return;
    }
    viewportHeight = height;
    keyboardSlide?.cancel();
    keyboardSlide = null;
    const shift = keyboardFrom - el.getBoundingClientRect().top;
    if (Math.abs(shift) < 1 || reducedMotion?.matches) {
      return;
    }
    keyboardSlide = host.animate({ translate: [`0 ${shift}px`, "0 0"] }, keyboardMotion);
  }
  function preventEdgeSwipe(event) {
    if (!event.cancelable) {
      return;
    }
    const touch = event.touches[0];
    if (!touch || touch.clientX > edgeZone && touch.clientX < view.innerWidth - edgeZone) {
      return;
    }
    const target = event.target;
    if (target && (host.contains(target) || options.backdrop()?.contains(target))) {
      event.preventDefault();
    }
  }
  function focusWithoutScrolling(event) {
    const target = event.target;
    if (!(target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement)) {
      return;
    }
    if (!el.contains(target) || target === doc.activeElement || driver.isMoving() || !event.cancelable) {
      return;
    }
    event.preventDefault();
    target.focus({ preventScroll: true });
  }
  let revealAtRest = false;
  function revealWhenStill() {
    if (driver.isMoving()) {
      revealAtRest = true;
    } else {
      revealFocused();
    }
  }
  function revealFocused() {
    const field = doc.activeElement;
    if (!(field instanceof HTMLElement) || !el.contains(field) || field === el || inNestedLayer2(field, el)) {
      return;
    }
    const area = scrollAreaAt(field, el, "bottom");
    if (!area) {
      return;
    }
    const visual = view.visualViewport;
    const visibleBottom = Math.min(area.getBoundingClientRect().bottom, visual ? visual.offsetTop + visual.height : view.innerHeight);
    const { top, bottom } = field.getBoundingClientRect();
    const margin = 16;
    const areaTop = area.getBoundingClientRect().top;
    const delta = bottom + margin > visibleBottom ? bottom + margin - visibleBottom : top - margin < areaTop ? top - margin - areaTop : 0;
    if (delta) {
      area.scrollBy({
        top: delta,
        behavior: reducedMotion?.matches ? "instant" : "smooth"
      });
    }
  }
  function relayout(immediate) {
    const first = !measured;
    if (measure() && !first) {
      driver.relayout(immediate, resolved[findSnapIndex(resolved, options.snapPoint())]?.id);
    }
  }
  function idOf(point) {
    const index = findSnapIndex(resolved, point);
    return resolved[index >= 0 ? index : 0]?.id;
  }
  const sheet = {
    element: el,
    parent: options.parent,
    open(animate) {
      if (destroyed) {
        return;
      }
      ancestors = [];
      for (let parent = options.parent();parent; parent = parent.parent()) {
        ancestors.push(parent.element);
      }
      measure();
      readConfig();
      if (options.themeColor()) {
        theme ??= dimThemeColor(doc, physics.dim);
      }
      if (animate) {
        effects.apply(closedExtentFor(side));
      }
      restoreBackdrop?.();
      const backdrop = options.backdrop();
      restoreBackdrop = backdrop && setStyles(backdrop, { "will-change": "opacity" });
      driver.open(idOf(options.snapPoint()), animate);
    },
    close: () => destroyed || driver.close(),
    snapTo(point, reason) {
      const index = findSnapIndex(resolved, point);
      if (index >= 0 && resolved[index].id !== driver.target()) {
        driver.snapTo(resolved[index].id, reason);
      }
    },
    nudge: () => driver.nudge(),
    snapPoints: () => resolved,
    target: () => valueOf(driver.target()),
    isInteractiveAt: (point) => isAtOrBelow(resolved, point, options.modalAbove()),
    refresh() {
      relayout(false);
    },
    destroy() {
      destroyed = true;
      observer.disconnect();
      keyboardSlide?.cancel();
      offs.forEach((off) => off());
      driver.destroy();
      effects.destroy();
      restoreBackdrop?.();
      theme?.restore();
      restoreStyles.forEach((restore) => restore());
      el.style.removeProperty("--available-height");
      el.style.removeProperty("--available-width");
      el.removeAttribute("data-driver");
      sheets.delete(el);
    }
  };
  return sheet;
}
function styleHost(host, side, atEnd) {
  const vertical = isVertical2(side);
  return setStyles(host, {
    position: "fixed",
    inset: "0 0 var(--keyboard-inset, 0px) 0",
    width: "auto",
    height: "auto",
    "max-width": "none",
    "max-height": "none",
    margin: "0",
    padding: "0",
    border: "0",
    background: "transparent",
    color: "inherit",
    overflow: "visible",
    display: "flex",
    "flex-direction": vertical ? "column" : "row",
    "justify-content": atEnd ? "flex-end" : "flex-start",
    "pointer-events": "none"
  });
}
function styleSheet(sheet, scrollSnap) {
  return setStyles(sheet, {
    "pointer-events": "auto",
    "overscroll-behavior": scrollSnap ? "auto" : "contain",
    "will-change": "translate"
  });
}
var controls = 'a[href], button, label, summary, [role="button"], [role="link"], [role="slider"], [tabindex]:not([tabindex="-1"])', isDragSurface = (target) => !target.closest(controls), none3 = () => {}, sheets, sheetLayers, edgeZone = 24, keyboardMotion, endOf = (host, side, sheet) => isVertical2(side) ? side === "bottom" : side === "right" !== (sheet.ownerDocument.defaultView?.getComputedStyle(host).direction === "rtl");
var init_sheet = __esm(() => {
  init_content_scroll();
  init_physics();
  init_snap_points();
  init_events();
  init_keyboard();
  init_env();
  init_sheet_axis();
  init_sheet_driver();
  init_sheet_effects();
  init_sheet_pointer();
  init_sheet_scroll_snap();
  init_theme_color();
  sheets = /* @__PURE__ */ new WeakSet;
  sheetLayers = /* @__PURE__ */ new WeakMap;
  keyboardMotion = {
    duration: 250,
    easing: "cubic-bezier(0.38, 0.7, 0.125, 1)"
  };
});

// node_modules/@ui-sdk/core/dist/foundation/popups/sheet-presentation.js
var exports_sheet_presentation = {};
__export(exports_sheet_presentation, {
  prepareVariables: () => prepareVariables,
  presentSheet: () => presentSheet
});
function styleBackdrop(host) {
  const slot = host.getAttribute("data-slot");
  if (!slot) {
    return;
  }
  writeStyle(host.ownerDocument, `ui-sdk-sheet-${slot}`, `@layer ui-sdk { :where([data-slot="${slot}"])::backdrop { background: var(--sheet-backdrop, rgb(0 0 0 / 0.2)); pointer-events: auto } }`);
}
function isolate(container, keep) {
  const restores = [];
  const walk = (node) => {
    for (const child of Array.from(node.children)) {
      if (keep.includes(child)) {
        continue;
      }
      if (keep.some((el) => el && child.contains(el))) {
        walk(child);
      } else if (child instanceof HTMLElement) {
        restores.push(setStyle(child, "display", "none"));
      }
    }
  };
  walk(container);
  return () => restores.forEach((restore) => restore());
}
function drillIn(el, popup, config) {
  let restore;
  const unbind = popup.bind(el, {
    ...config,
    position: undefined,
    inline: true,
    onShow() {
      const [parent, trigger] = config.drillIn();
      if (parent) {
        restore = isolate(parent, [el, trigger]);
      }
      return () => restore?.();
    },
    onClose() {
      restore?.();
      restore = setStyle(el, "display", "none");
    }
  });
  return () => {
    unbind();
    restore?.();
  };
}
function presentSheet(el, popup, config) {
  if (config.drillIn) {
    return drillIn(el, popup, config);
  }
  const host = el.parentElement;
  if (!host) {
    return;
  }
  styleBackdrop(host);
  let sheet;
  return popup.bind(el, {
    ...config,
    position: undefined,
    host: () => host,
    onShow(layer) {
      const shown = showSheet(el, host, popup, config, layer);
      sheet = shown.sheet;
      return () => {
        shown.hide();
        sheet = undefined;
      };
    },
    onClose: () => sheet?.close()
  });
}
function showSheet(el, host, popup, config, layer) {
  let rest = null;
  const stackedOn = parentSheet(layer);
  const dimsHost = !config.backdrop?.();
  const sheet = attachSheet(el, {
    host,
    snapPoints: () => config.snapPoints ?? ["content"],
    snapPoint: () => rest,
    backdrop: config.backdrop,
    hostBackdrop: dimsHost,
    dismissible: config.dismissible,
    onDismissAttempt: config.onDismissAttempt,
    parent: () => stackedOn?.(),
    onSnap: (point) => rest = point,
    onDismiss(event) {
      popup.requestClose("swipe", event);
      requestAnimationFrame(() => {
        const point = rest ?? sheet.snapPoints()[0]?.value;
        if (layer.active() && point !== undefined) {
          sheet.snapTo(point, "imperative");
        }
      });
    }
  });
  sheetLayers.set(layer, () => sheet);
  config.onSheet?.(sheet);
  const offGrow = on(el, "focusin", (event) => {
    const largest = sheet.snapPoints().at(-1);
    if (largest && sheet.snapPoints().length > 1 && event.target.matches("input, textarea")) {
      sheet.snapTo(largest.value, "imperative");
    }
  });
  const color = dimsHost ? getComputedStyle(el).getPropertyValue("--sheet-backdrop") : "transparent";
  if (color) {
    host.style.setProperty("--sheet-backdrop", color);
  }
  if (layer.active()) {
    sheet.open(popup.opener() !== "initial");
  }
  return {
    sheet,
    hide() {
      offGrow();
      sheetLayers.delete(layer);
      sheet.destroy();
      config.onSheet?.(undefined);
      host.style.removeProperty("--sheet-backdrop");
    }
  };
}
var init_sheet_presentation = __esm(() => {
  init_events();
  init_style();
  init_sheet();
  init_sheet_effects();
});

// node_modules/property-information/lib/util/types.js
var exports_types = {};
__export(exports_types, {
  boolean: () => boolean,
  booleanish: () => booleanish,
  commaOrSpaceSeparated: () => commaOrSpaceSeparated,
  commaSeparated: () => commaSeparated,
  number: () => number,
  overloadedBoolean: () => overloadedBoolean,
  spaceSeparated: () => spaceSeparated
});

// node_modules/micromark/lib/constructs.js
var exports_constructs = {};
__export(exports_constructs, {
  attentionMarkers: () => attentionMarkers,
  contentInitial: () => contentInitial,
  disable: () => disable,
  document: () => document3,
  flow: () => flow2,
  flowInitial: () => flowInitial,
  insideSpan: () => insideSpan,
  string: () => string2,
  text: () => text4
});

// node_modules/@solidjs/signals/dist/prod/core/error.js
class NotReadyError extends Error {
  constructor(r) {
    const o = Error;
    const t = o.stackTraceLimit;
    if (t)
      o.stackTraceLimit = 0;
    super();
    if (t)
      o.stackTraceLimit = t;
    this.source = r;
  }
}

class StatusError extends Error {
  constructor(r, o) {
    try {
      var t = String(o instanceof Error ? o.message : o);
    } catch {}
    super(t, {
      cause: o
    });
    this.source = r;
  }
}
function unwrapStatusError(r) {
  return r instanceof StatusError ? r.cause : r;
}
class NoOwnerError extends Error {
  constructor() {
    super("");
  }
}

class ContextNotFoundError extends Error {
  constructor() {
    super("");
  }
}

// node_modules/@solidjs/signals/dist/prod/core/constants.js
var REACTIVE_NONE = 0;
var REACTIVE_CHECK = 1 << 0;
var REACTIVE_DIRTY = 1 << 1;
var REACTIVE_RECOMPUTING_DEPS = 1 << 2;
var REACTIVE_IN_HEAP = 1 << 3;
var REACTIVE_IN_HEAP_HEIGHT = 1 << 4;
var REACTIVE_ZOMBIE = 1 << 5;
var REACTIVE_DISPOSED = 1 << 6;
var REACTIVE_JOINED = 1 << 7;
var REACTIVE_SNAPSHOT_STALE = 1 << 8;
var REACTIVE_LAZY = 1 << 9;
var REACTIVE_MANUAL_WRITE = 1 << 10;
var REACTIVE_FRAME_READ = 1 << 11;
var REACTIVE_MISSED_WAKE = 1 << 12;
var REACTIVE_REASK = 1 << 13;
var REACTIVE_STAGED_READ = 1 << 14;
var REACTIVE_PROBED = 1 << 15;
var REACTIVE_LANE_DIRTY = 1 << 16;
var REACTIVE_LANE_READ = 1 << 17;
var REACTIVE_SCREEN_READ = 1 << 18;
var REACTIVE_PROBE_UNANSWERED = 1 << 19;
var REACTIVE_WINDOW = 1 << 21;
var REACTIVE_AHEAD = 1 << 20;
var REACTIVE_RELEASE_AFTER = 1 << 22;
var REACTIVE_OWNER_READS = 1 << 23;
var WINDOW_KINDS = 24;
var CONFIG_OWNED_WRITE = 1 << 0;
var CONFIG_NO_SNAPSHOT = 1 << 1;
var CONFIG_TRANSPARENT = 1 << 2;
var CONFIG_IN_SNAPSHOT_SCOPE = 1 << 3;
var CONFIG_CHILDREN_FORBIDDEN = 1 << 4;
var CONFIG_AUTO_DISPOSE = 1 << 5;
var CONFIG_SYNC = 1 << 6;
var CONFIG_STAGED = 1 << 7;
var CONFIG_HELD = 1 << 8;
var CONFIG_HELD_FRAME = 1 << 20;
var CONFIG_INPUTS_PUBLISHED = 1 << 10;
var CONFIG_OVERRIDE = 1 << 11;
var CONFIG_SLOT_NODE = 1 << 12;
var CONFIG_MANUAL_WRITE = 1 << 18;
var CONFIG_STAGED_ERROR = 1 << 21;
var CONFIG_GUESS = 1 << 13;
var CONFIG_VERDICT = 1 << 15;
var CONFIG_REDERIVE = 1 << 14;
var CONFIG_LAGS = 1 << 19;
var CONFIG_AUTHORITATIVE = 1 << 17;
var CONFIG_HAS_SNAPSHOT = 1 << 9;
var CONFIG_FRESH_READ = 1 << 16;
var CONFIG_PROMOTED = 1 << 22;
var CONFIG_FRAME = 1 << 23;
var CONFIG_MOUNT_AHEAD = 1 << 24;
var CONFIG_ASYNC = 1 << 29;
var CONFIG_OWN_PROBE = REACTIVE_WINDOW << 9;
var CONFIG_AHEAD = REACTIVE_AHEAD << 11;
var STATUS_NONE = 0;
var STATUS_PENDING = 1 << 0;
var STATUS_ERROR = 1 << 1;
var STATUS_UNINITIALIZED = 1 << 2;
var STATUS_NO_VALUE = 1 << 3;
var CAUGHT_REARMED = 2;
var EFFECT_RENDER = 1;
var EFFECT_USER = 2;
var EFFECT_TRACKED = 3;
var NOT_PENDING = {};
var NO_SNAPSHOT = {};
var SUPPORTS_PROXY = typeof Proxy === "function";
var defaultContext = {};
var $REFRESH = Symbol("refresh");
var NewSet = Set;

// node_modules/@solidjs/signals/dist/prod/core/owner.js
function markDisposal(e) {
  let n = e.pe;
  while (n) {
    n.R |= REACTIVE_ZOMBIE;
    markDisposal(n);
    n = n.Ge;
  }
}
var cleanupError;
function runCleanup(e) {
  try {
    e();
  } catch (e) {
    cleanupError ||= [e];
    schedule();
  }
}
function rethrowCleanupError(e) {
  const n = cleanupError;
  cleanupError = undefined;
  if (n && !e)
    throw n[0];
}
function disposeChildren(e, n = false, r) {
  const t = e.R;
  if (t & REACTIVE_DISPOSED)
    return;
  if (n) {
    if (!r && e.T !== null && (e.T.me !== null || e.T.Le !== null))
      disposeChildren(e, false, true);
    e.R = t | REACTIVE_DISPOSED;
    if (e.X) {
      clearInFlight(e);
      if (e.m & STATUS_PENDING && e.T?.Re != null || t & REACTIVE_FRAME_READ || pendingNodes.length)
        schedule();
    }
  }
  let l = r ? e.T.me : e.pe;
  if (r)
    e.T.me = null;
  else
    e.pe = null;
  while (l) {
    l.l &= ~CONFIG_AUTO_DISPOSE;
    deleteFromHeap(l, dirtyQueue);
    clearDeps(l);
    l.Me = l;
    disposeChildren(l, true);
    l = l.Ge;
  }
  if (!r)
    e.be = 0;
  if (n && !r && !(t & REACTIVE_ZOMBIE) && e._parent !== null && !(e._parent.R & REACTIVE_DISPOSED)) {
    const n = e.Me;
    const r = e.Ge;
    if (n !== null)
      n.Ge = r;
    else
      e._parent.pe = r;
    if (r !== null)
      r.Me = n;
    e.Me = null;
  }
  runDisposal(e, r);
  if (n && e.ze) {
    const n = e.ze;
    e.ze = undefined;
    runCleanup(n);
  }
}
function linkChild(e, n) {
  const r = e.pe;
  n.Me = null;
  n.Ge = r;
  if (r !== null)
    r.Me = n;
  e.pe = n;
}
function runDisposal(e, n) {
  const r = n ? e.T.Le : e.ke;
  if (!r)
    return;
  if (n)
    e.T.Le = null;
  else
    e.ke = null;
  if (Array.isArray(r)) {
    for (let e = r.length - 1;e >= 0; e--) {
      runCleanup(r[e]);
    }
  } else {
    runCleanup(r);
  }
}
function childId(e, n) {
  while (e.l & CONFIG_TRANSPARENT && e._parent)
    e = e._parent;
  if (e.id != null)
    return formatId(e.id, n ? e.be++ : e.be);
  throw new Error;
}
function getNextChildId(e) {
  return childId(e, true);
}
function inheritId(e, n, r) {
  return e?.id ?? (n ? r?.id : r?.id != null ? getNextChildId(r) : undefined);
}
function formatId(e, n) {
  const r = n.toString(36), t = r.length - 1;
  return e + (t ? String.fromCharCode(64 + t) : "") + r;
}
function getObserver() {
  return tracking ? context : null;
}
function getOwner() {
  return context;
}
function cleanup(e, n = context) {
  if (!n)
    return e;
  if (!n.ke)
    n.ke = e;
  else if (Array.isArray(n.ke))
    n.ke.push(e);
  else
    n.ke = [n.ke, e];
  return e;
}
function isDisposed(e) {
  return !!(e.R & REACTIVE_DISPOSED);
}
function disposeRootSelf(e = true) {
  disposeChildren(this, e);
  if (cleanupError && !globalQueue.Y)
    rethrowCleanupError();
}
function createOwner(e) {
  const n = context;
  const r = e?.transparent ?? false;
  const t = {
    id: inheritId(e, r, n),
    l: r ? CONFIG_TRANSPARENT : 0,
    R: REACTIVE_NONE,
    Qe: true,
    Ke: n?.Qe ? n.Ke : n,
    pe: null,
    Ge: null,
    Me: null,
    ke: null,
    A: n?.A || defaultContext,
    be: 0,
    T: null,
    _parent: n,
    dispose: disposeRootSelf
  };
  if (n)
    linkChild(n, t);
  return t;
}
function createRoot(e, n) {
  const r = createOwner(n);
  return runWithOwner(r, e, disposeRootSelf.bind(r, true));
}

// node_modules/@solidjs/signals/dist/prod/core/scheduler.js
var laneReadHook = null;
var laneStageHook = null;
var laneOutcomeHook = null;
var laneWriteHook = null;
var applyGuessesHook = null;
var laneSeamsHook = null;
var laneCorrectionsHook = null;
var endLanesHook = null;
var lanesBlockedHook = null;
var laneAdoptHook = null;
var laneServedHook = null;
var guessing = false;
var catchHook = null;
var freshHook = null;
var hiddenHook = null;
var boundarySeamHook = null;
var heldRunHook = null;
var storeParkHook = null;
var storeCommitHook = null;
function installStoreHooks(e, o) {
  storeParkHook = e;
  storeCommitHook = o;
}
var releaseMarksHook = null;
var releaseAmbientMarksHook = null;
var observeFlightHook = null;
var holdWorkHook = null;
var stageMarkHook = null;
var keepReadersHook = null;
var attachHook = null;
var holdStagingHook = null;
var revertHook = null;
var passHook = null;
var wireExternalSourceHook = undefined;
var externalUntrackHook = undefined;
var transactions = [];
function newTransaction(e, o = null) {
  const n = {
    ln: [],
    rn: [[], []],
    fn: [],
    eo: null,
    _parent: o,
    P: e,
    Pe: null,
    tt: 0,
    nt: false,
    nn: null,
    Ue: false,
    un: false,
    I: null
  };
  if (!e)
    transactions.push(n);
  return n;
}
var passLane = null;
function setPassLane(e) {
  passLane = e;
}
var flushTransaction = null;
var passTx = null;
function joinPassTx(e, o) {
  if (globalQueue.Y && !o || flushTransaction !== null)
    return joinFuture(e);
  if (passTx === null)
    passTx = resolveTx(e);
  else
    merge(resolveTx(e), passTx);
  schedule();
}
function txOf(e) {
  return e.T.Re = resolveTx(e.T.Re);
}
function liveTx(e) {
  e = resolveTx(e);
  return transactions.indexOf(e) !== -1 ? e : null;
}
function resolveTx(e) {
  while (e.eo !== null)
    e = e.eo;
  return e;
}
function joinFuture(e) {
  if (laneStageHook && e?.P)
    return;
  const o = e && liveTx(e), n = flushTransaction;
  if (n === null) {
    if (e === null || o)
      flushTransaction = o || newTransaction(false);
  } else if (o)
    merge(o, n);
  if (!globalQueue.Y)
    schedule();
}
var adopted = [];
function merge(e, o) {
  e = resolveTx(e);
  o = resolveTx(o);
  if (e === o || e.P || o.P)
    return;
  if (observeFlightHook && adopter)
    adopted.push(e, o.nt);
  e.eo = o;
  o.tt += e.tt;
  o.nt ||= e.nt;
  append(o.ln, e.ln);
  append(o.rn[0], e.rn[0]);
  append(o.rn[1], e.rn[1]);
  append(o.fn, e.fn);
  if (e.I !== null)
    append(o.I ??= [], e.I);
  transactions.splice(transactions.indexOf(e), 1);
}
function blocked(e) {
  return e.tt !== 0 || blockedBy(e.ln, e) || !!lanesBlockedHook?.(e);
}
var judge = null;
function blockedBy(e, o, n) {
  for (let t = 0;t < e.length; t++) {
    const l = e[t];
    if (!(l.m & STATUS_PENDING) || l.R & REACTIVE_DISPOSED || l.l & CONFIG_GUESS || l.T.Re !== null && txOf(l) !== o || n && !n(l, o) || guessing && o.P && l.T.se && reasks(l))
      continue;
    if (l.i === EFFECT_RENDER) {
      if (!(observeFlightHook && l.l & CONFIG_AHEAD && !o.P) && onScreen(l, judge ?? o))
        return true;
      continue;
    }
    for (let e = l.o;e !== null; e = e.t) {
      const n = e.u;
      if ((n.i === EFFECT_RENDER && n.m & STATUS_PENDING && !(observeFlightHook && n.l & CONFIG_AHEAD && !o.P) || n.R & REACTIVE_FRAME_READ || n.l & CONFIG_REDERIVE && n.m === STATUS_PENDING) && (e.Ne === n.de || n.T?.U != null) && !(n.R & REACTIVE_DISPOSED) && onScreen(n, judge ?? o))
        return true;
    }
  }
  return false;
}
function onScreen(e, o) {
  return !hiddenHook?.(e) && !(e.R & REACTIVE_ZOMBIE && removalStagedBy(e, o));
}
function removalStagedBy(e, o) {
  while (e?.R & REACTIVE_ZOMBIE)
    e = e._parent;
  return e?.l & CONFIG_HELD && e.T?.Re != null && txOf(e) === resolveTx(o);
}
var heldTrims = [];
function heldTrim(e) {
  heldTrims.push(e);
}
var deferredZombies = [];
function deferZombie(e) {
  deleteFromHeap(e, dirtyQueue);
  e.R &= -4;
  deferredZombies.push(e);
}
function holdNode(e, o) {
  e.l |= CONFIG_HELD;
  list(e, o);
}
function list(e, o) {
  const n = ext(e);
  if (n.Re === o)
    return;
  n.Re = o;
  o.ln.push(e);
}
function holdFrame(e, o) {
  for (let n = e.pe;n !== null; n = n.Ge) {
    if (n.T?.Re?.P)
      continue;
    if (n.X !== undefined) {
      if (!(n.l & CONFIG_HELD))
        holdNode(n, o);
      n.l |= CONFIG_HELD_FRAME;
    }
    holdFrame(n, o);
  }
}
function unhold(e) {
  e.T.Re = null;
  e.l &= ~CONFIG_HELD;
}
var dirtyQueue = {
  et: new Array(2000).fill(undefined),
  p: false,
  Fe: 0,
  Et: 0
};
var clock = 0;
var scheduled = false;
var halted = false;
var haltNotified = false;
var syncDepth = 0;
var actionDepth = 0;
var question = 0;
function setQuestion(e) {
  question = e;
}
var MAINLINE_QUESTION = 2147483647;
function schedule() {
  if (halted) {
    notifyHalted();
    return;
  }
  if (scheduled)
    return;
  scheduled = true;
  if (!syncDepth && !globalQueue.Y) {
    queueMicrotask(flush);
  }
}
var ROOT_ERROR_HOOK = Symbol.for("solid-js/root-error-hook");
var HALTED = "[REACTIVITY_HALTED]";
function haltReactivity(e) {
  if (halted)
    return;
  halted = true;
  rethrowCleanupError(true);
  let o = HALTED;
  const n = e !== undefined && globalThis.reportError;
  n || e === undefined ? console.error(o) : console.error(o, e);
  n && n(e);
}
function notifyHalted() {
  if (haltNotified)
    return;
  haltNotified = true;
  console.error(HALTED);
}
class GlobalQueue {
  rn = [[], []];
  Y = false;
  flush() {
    if (this.Y)
      return;
    this.Y = true;
    resyncUnflushedCompanions();
    passLane = null;
    passTx = null;
    try {
      sweepDormant();
      if (revertHook)
        revertHook();
      runHeap(dirtyQueue, GlobalQueue._e);
      this.settle();
      clock++;
      if (false)
        ;
      scheduled = dirtyQueue.Et >= dirtyQueue.Fe || pendingNodes.length !== 0;
      this.run(EFFECT_RENDER);
      this.run(EFFECT_USER);
      if (false)
        ;
      if (false)
        ;
      if (false)
        ;
    } finally {
      this.Y = false;
      passTx = null;
    }
  }
  settle() {
    if (laneCorrectionsHook?.())
      runHeap(dirtyQueue, GlobalQueue._e);
    const e = flushTransaction;
    flushTransaction = null;
    applyGuessesHook?.(e);
    const o = e !== null && !e.P ? resolveTx(e) : null;
    if (o !== null) {
      const e = pendingNodes.length;
      for (let n = 0;n < e; n++) {
        const e = pendingNodes[n];
        if (!(e.l & (CONFIG_HELD | CONFIG_OVERRIDE)) && (e.T === null || e.T.Re === null || !e.T.Re.P)) {
          if (e.ue === NOT_PENDING && e.m & STATUS_UNINITIALIZED && e.i !== EFFECT_RENDER)
            continue;
          if (e.ue !== NOT_PENDING && !(e.m & (STATUS_PENDING | STATUS_UNINITIALIZED)) && e.T?.me == null && e.T?.Le == null && !e.T?.Te && isSame(e, e.le, e.ue)) {
            e.ue = NOT_PENDING;
            e.l &= ~CONFIG_STAGED;
            continue;
          }
          holdNode(e, o);
        }
        if (e.l & CONFIG_STAGED)
          holdFrame(e, o);
      }
      pendingNodes.length = 0;
      storeParkHook?.(o);
      const n = deferredZombies.splice(0);
      if (observeFlightHook) {
        n.sort((e, o) => e.he - o.he);
        for (const e of n) {
          const o = e.o;
          if ((e.R & (REACTIVE_DISPOSED | REACTIVE_ZOMBIE)) === REACTIVE_ZOMBIE && e.l & CONFIG_VERDICT && !(o && o.u === e._parent && !o.t))
            recompute(e);
        }
      }
    } else {
      commitPendingNodes();
      for (let e = 0;e < heldTrims.length; e++) {
        const o = heldTrims[e];
        if (o.T?.U == null && !o.Ae)
          trimStaleDeps(o);
      }
    }
    if (heldTrims.length)
      heldTrims.length = 0;
    const n = this.rn;
    let t = null;
    if (laneSeamsHook) {
      this.rn = t = [[], []];
      laneSeamsHook(o);
      if (stagedReaders.length)
        stagedReaders.length = 0;
    }
    this.rn = [[], []];
    for (let e = transactions.length - 1;e >= 0; e--) {
      const o = transactions[e];
      if (blocked(o))
        continue;
      if (flushTransaction && resolveTx(flushTransaction) === o)
        flushTransaction = null;
      transactions.splice(e, 1);
      endLanesHook?.(o);
      land(o);
      e = transactions.length;
    }
    storeCommitHook?.();
    const l = o && liveTx(o);
    releaseAmbientMarksHook?.(l);
    const s = l !== null;
    for (let e = 0;e < 2; e++) {
      if (s)
        append(l.rn[e], n[e]);
      this.rn[e] = s || t?.[e].length || this.rn[e].length ? (t ? t[e] : []).concat(s ? [] : n[e], this.rn[e]) : n[e];
    }
    if (deferredZombies.length !== 0) {
      const e = deferredZombies.splice(0).sort((e, o) => e.he - o.he);
      for (let o = 0;o < e.length; o++) {
        if (!(e[o].R & REACTIVE_DISPOSED))
          recompute(e[o]);
      }
    }
    boundarySeamHook?.();
  }
  run(e) {
    const o = this.rn[e - 1];
    if (o.length) {
      this.rn[e - 1] = [];
      runQueue(o, e);
    }
  }
  enqueue(e, o, n = passLane) {
    if (e)
      ((n?.P) ? n : this).rn[e - 1].push(o);
    schedule();
  }
  notify(e, o, n, t) {
    if (catchHook?.(e, n & o, t))
      return true;
    if (o & STATUS_PENDING) {
      if (n & STATUS_PENDING) {
        if (passLane === null)
          joinFuture(null);
      }
      return true;
    }
    return false;
  }
}
function reruns(e) {
  let o;
  for (let n = 0;n < e.fn.length; n++) {
    const t = e.fn[n];
    const l = t.T?.U?.source;
    if (t.R & REACTIVE_DISPOSED || t.m & STATUS_ERROR && (t.i || !(t.l & CONFIG_FRAME)) && l !== t && (l?.m ?? STATUS_ERROR) & STATUS_ERROR)
      continue;
    if (t.R & REACTIVE_FRAME_READ || observeFlightHook && t.l & CONFIG_VERDICT) {
      o = 1;
      if (!e.P)
        t.R &= ~REACTIVE_FRAME_READ;
      t.Ae = false;
      for (let e = t.pe;e !== null; e = e.Ge)
        if (e.i)
          e.Ae = false;
      laneAdoptHook?.(t);
      enqueueSub(t);
    }
  }
  e.fn.length = 0;
  return o;
}
function land(e) {
  const o = reruns(e);
  if (releaseMarksHook && e.I !== null)
    releaseMarksHook(e.I);
  for (let o = 0;o < e.ln.length; o++) {
    const n = e.ln[o];
    if (n.T.Re === null || txOf(n) !== e)
      continue;
    n.T.Re = null;
    commitPendingNode(n);
  }
  if (o)
    globalQueue.rn[1].push(() => releaseQueues(e));
  else
    releaseQueues(e);
}
function releaseQueues(e) {
  for (let o = 0;o < 2; o++) {
    append(globalQueue.rn[o], e.rn[o]);
    e.rn[o] = [];
  }
}
function append(e, o) {
  for (let n = 0;n < o.length; n++)
    e.push(o[n]);
}
var pendingNodes = [];
var heldRewrites = [];
var stagedReaders = [];
function staleReader(e, o) {
  o.fn.push(e);
  e.R |= REACTIVE_FRAME_READ;
}
function queuePendingNode(e) {
  pendingNodes.push(e);
  if (!globalQueue.Y)
    markUnflushedStaged();
}
var notifyEpoch = 0;
function bumpNotifyEpoch() {
  notifyEpoch++;
}
function insertSubs(e) {
  e.we = notifyEpoch;
  const o = e.l;
  const n = (o & CONFIG_HAS_SNAPSHOT) !== 0 && e.T?.De !== undefined;
  for (let o = e.o;o !== null; o = o.t) {
    const t = o.u;
    if (t.R & REACTIVE_RECOMPUTING_DEPS && o.Ne === t.de && (o !== t._ || !e.X))
      t.R |= REACTIVE_MISSED_WAKE;
    if (n && t.l & CONFIG_IN_SNAPSHOT_SCOPE) {
      t.R |= REACTIVE_SNAPSHOT_STALE;
      continue;
    }
    enqueueSub(t);
    if (t.R & REACTIVE_OWNER_READS)
      markNode(t._parent, REACTIVE_CHECK);
  }
}
function reasks(e, o = new NewSet) {
  return [...e.T.se ?? [e]].every((n) => n === e ? n.T.Ve : o.has(n) || (o.add(n), reasks(n, o)));
}
function laneDirty(e, o) {
  insertSubs(e);
  for (let n = e.o;n !== null; n = n.t) {
    const t = n.u;
    let l = t.T?.Re, s = t.i === EFFECT_RENDER;
    if ((t.m & (STATUS_PENDING | STATUS_UNINITIALIZED)) === STATUS_PENDING && !(t.l & CONFIG_OVERRIDE) && (reasks(t) || !t.i && l && !l.P && resolveTx(l) === resolveTx(o._parent)))
      list(t, l = o);
    if (s && e.l & CONFIG_VERDICT)
      t.l |= CONFIG_VERDICT, t.R &= ~REACTIVE_LANE_DIRTY;
    if (l?.P ? sameLane(l, o) || t.R & REACTIVE_ZOMBIE : t.i)
      t.R |= REACTIVE_LANE_DIRTY;
  }
}
function queueEffectRun(e) {
  e.Ae = true;
  globalQueue.enqueue(e.i, e.W ??= GlobalQueue.q.bind(null, e));
}
function sameLane(e, o) {
  return e === o || e.nn !== null && e.nn === o.nn;
}
function applyStaged(e) {
  return e.ue !== NOT_PENDING && (e.le = e.ue, e.ue = NOT_PENDING);
}
function superseded(e) {
  return !(e.m & STATUS_UNINITIALIZED) && !!e.T?.Ee && !e.T.Ve && (e.ue = NOT_PENDING, true);
}
function commitPendingNode(e) {
  if (!e.X) {
    e.l &= -385;
    applyStaged(e);
    return;
  }
  const o = (e.m & STATUS_PENDING) !== 0 && (e.ue === NOT_PENDING || superseded(e));
  const n = e.l & CONFIG_STAGED_ERROR;
  if (!o && e.T)
    e.T.Te = null;
  e.l = o ? e.l & -1048833 | CONFIG_INPUTS_PUBLISHED : e.l & -3147137;
  if (n) {
    const o = e.ue;
    e.ue = NOT_PENDING;
    e.ie = clock + 1;
    notifyStatus(e, STATUS_ERROR, o);
  } else if (applyStaged(e)) {
    e.m &= ~STATUS_UNINITIALIZED;
    if (e.T != null)
      e.T.Ve = false, e.T.je = NOT_PENDING;
    if (e.i && e.i !== EFFECT_TRACKED)
      queueEffectRun(e);
  }
  e.Ie = false;
  e.R &= ~REACTIVE_MANUAL_WRITE;
  if (e.T?.U == null)
    trimStaleDeps(e);
  if (!(e.m & STATUS_PENDING))
    e.m &= ~STATUS_UNINITIALIZED;
  if (!o && e.T != null && (e.T.me !== null || e.T.Le !== null))
    GlobalQueue.Ce(e, false, true);
}
function commitPendingNodes() {
  for (let e = 0;e < pendingNodes.length; e++) {
    const o = pendingNodes[e];
    if (!(o.l & (CONFIG_OVERRIDE | CONFIG_HELD)))
      commitPendingNode(o);
  }
  pendingNodes.length = 0;
}
var globalQueue = new GlobalQueue;
function flush(e) {
  if (actionDepth > 0) {
    return e ? e() : undefined;
  }
  if (e) {
    syncDepth++;
    try {
      return e();
    } finally {
      try {
        flush();
      } finally {
        syncDepth--;
      }
    }
  }
  if (globalQueue.Y) {
    return;
  }
  if (halted)
    return;
  while (scheduled) {
    globalQueue.flush();
  }
  rethrowCleanupError();
}
function runQueue(e, o) {
  for (let n = 0;n < e.length; n++)
    e[n](o);
}

// node_modules/@solidjs/signals/dist/prod/core/heap.js
function enqueueSub(e) {
  if (dirtyQueue.Fe > e.he)
    dirtyQueue.Fe = e.he;
  insertIntoHeap(e, dirtyQueue);
}
function actualInsertIntoHeap(e, t) {
  const E = (e._parent?.Qe ? e._parent.Ke?.he : e._parent?.he) ?? -1;
  if (E >= e.he)
    e.he = E + 1;
  const n = e.he;
  const I = t.et[n];
  if (I === undefined)
    t.et[n] = e;
  else {
    const t = I.We;
    t.ve = e;
    e.We = t;
    I.We = e;
  }
  if (n > t.Et)
    t.Et = n;
}
function insertIntoHeap(e, t) {
  let E = e.R;
  if (E & (REACTIVE_IN_HEAP | REACTIVE_RECOMPUTING_DEPS))
    return;
  if (E & REACTIVE_CHECK) {
    e.R = E & -4 | REACTIVE_DIRTY | REACTIVE_IN_HEAP;
  } else {
    e.R = E | REACTIVE_IN_HEAP;
    if (t.p)
      markNode(e);
  }
  if (!(E & REACTIVE_IN_HEAP_HEIGHT))
    actualInsertIntoHeap(e, t);
}
function insertIntoHeapHeight(e, t) {
  let E = e.R;
  if (E & (REACTIVE_IN_HEAP | REACTIVE_RECOMPUTING_DEPS | REACTIVE_IN_HEAP_HEIGHT))
    return;
  e.R = E | REACTIVE_IN_HEAP_HEIGHT;
  actualInsertIntoHeap(e, t);
}
function deleteFromHeap(e, t) {
  const E = e.R;
  if (!(E & (REACTIVE_IN_HEAP | REACTIVE_IN_HEAP_HEIGHT)))
    return;
  e.R = E & -25;
  const n = e.he;
  if (e.We === e)
    t.et[n] = undefined;
  else {
    const E = e.ve;
    const I = t.et[n];
    const i = E ?? I;
    if (e === I)
      t.et[n] = E;
    else
      e.We.ve = E;
    i.We = e.We;
  }
  e.We = e;
  e.ve = undefined;
}
function markHeap(e) {
  if (e.p)
    return;
  e.p = true;
  for (let t = 0;t <= e.Et; t++) {
    for (let E = e.et[t];E !== undefined; E = E.ve) {
      if (E.R & REACTIVE_IN_HEAP)
        markNode(E);
    }
  }
}
function markNode(e, t = REACTIVE_DIRTY) {
  const E = e.R;
  if ((E & (REACTIVE_CHECK | REACTIVE_DIRTY)) >= t)
    return;
  e.R = E & -4 | t;
  for (let t = e.o;t !== null; t = t.t) {
    markNode(t.u, REACTIVE_CHECK);
  }
}
function runHeap(e, t) {
  e.p = false;
  for (e.Fe = 0;e.Fe <= e.Et; e.Fe++) {
    let E = e.et[e.Fe];
    while (E !== undefined) {
      if (E.R & REACTIVE_IN_HEAP)
        t(E);
      else
        adjustHeight(E, e);
      E = e.et[e.Fe];
    }
  }
  e.Et = 0;
}
function adjustHeight(e, t) {
  deleteFromHeap(e, t);
  let E = e.he;
  for (let t = e.C;t; t = t.G) {
    const e = t.S;
    if (e.X && e.he >= E)
      E = e.he + 1;
  }
  if (e.he !== E) {
    e.he = E;
    liftOwned(e, E);
    for (let E = e.o;E !== null; E = E.t)
      if (E.u !== e._parent)
        insertIntoHeapHeight(E.u, t);
  }
}
function liftOwned(e, t) {
  for (let E = e.pe;E; E = E.Ge)
    if (E.Qe)
      liftOwned(E, t);
    else if (E.he <= t) {
      const e = E.R & (REACTIVE_IN_HEAP | REACTIVE_IN_HEAP_HEIGHT);
      deleteFromHeap(E, dirtyQueue);
      E.he = t + 1;
      if (e)
        (e & REACTIVE_IN_HEAP ? insertIntoHeap : insertIntoHeapHeight)(E, dirtyQueue);
      liftOwned(E, t + 1);
    }
}

// node_modules/@solidjs/signals/dist/prod/core/graph.js
var slotUnobservedHook;
function setSlotUnobserved(e) {
  slotUnobservedHook = e;
}
function unlinkSubs(e) {
  const n = e.S;
  const l = e.G;
  const o = e.t;
  const s = e.en;
  if (o !== null)
    o.en = s;
  else
    n.Ze = s;
  if (s !== null)
    s.t = o;
  else {
    n.o = o;
    if (o === null) {
      if (n.l & CONFIG_SLOT_NODE)
        slotUnobservedHook(n);
      else if (n.T?.Ye)
        runCleanup(n.T.Ye);
      n.X && n.l & CONFIG_AUTO_DISPOSE && !(n.R & REACTIVE_ZOMBIE) && !(n.m & STATUS_PENDING) && (deferredReleases ? deferredReleases.push(n) : unobserved(n));
    }
  }
  return l;
}
function trimStaleDeps(e) {
  const n = e._;
  let l = n !== null ? n.G : e.C;
  if (l !== null) {
    do {
      l = unlinkSubs(l);
    } while (l !== null);
    if (n !== null)
      n.G = null;
    else
      e.C = null;
  }
}
function clearDeps(e) {
  if (e.C) {
    e._ = null;
    trimStaleDeps(e);
  }
}
var deferredReleases = null;
var deferReleases = (e) => deferredReleases = e;
function unobserved(e) {
  deleteFromHeap(e, dirtyQueue);
  clearDeps(e);
  disposeChildren(e, true);
}
var dormantNodes = new NewSet;
function sweepDormant() {
  if (dormantNodes.size === 0)
    return;
  for (const e of dormantNodes) {
    if (!e.o && e.l & CONFIG_AUTO_DISPOSE && !(e.m & STATUS_PENDING) && !(e.R & (REACTIVE_DISPOSED | REACTIVE_ZOMBIE))) {
      unobserved(e);
    }
  }
  dormantNodes.clear();
}
function link(e, n) {
  const l = n._;
  if (l !== null && l.S === e)
    return;
  let o = null;
  const s = n.R & REACTIVE_RECOMPUTING_DEPS;
  if (s) {
    o = l !== null ? l.G : n.C;
    if (o !== null && o.S === e) {
      o.Ne = n.de;
      return n._ = o;
    }
  }
  const r = e.Ze;
  if (r !== null && r.u === n && (!s || r.Ne === n.de))
    return;
  const t = n._ = e.Ze = {
    S: e,
    u: n,
    G: o,
    en: r,
    t: null,
    Ne: n.de
  };
  if (l !== null)
    l.G = t;
  else
    n.C = t;
  if (r !== null)
    r.t = t;
  else
    e.o = t;
  bumpNotifyEpoch();
}

// node_modules/@solidjs/signals/dist/prod/core/async.js
function addPendingSource(e, n) {
  if (e.T?.se?.has(n))
    return false;
  (ext(e).se ??= new NewSet).add(n);
  return true;
}
function removePendingSource(e, n) {
  const t = e.T?.se;
  if (!t?.delete(n))
    return false;
  if (!t.size)
    e.T.se = undefined;
  return true;
}
function clearInFlight(e) {
  if (e.T !== null)
    e.T.Ee = null;
}
function clearPendingSources(e) {
  if (e.T !== null)
    e.T.se = undefined;
}
function retryReaches(e, n) {
  for (let t = e.C;t; t = t.G) {
    const e = t.S;
    if (!(e.R & REACTIVE_DISPOSED) && (e === n ? e.m & STATUS_PENDING : e.T?.se?.has(n)))
      return true;
  }
  return false;
}
function parkLoadingWindow(e, n) {
  ext(e).fe = true;
  if (n.source)
    addPendingSource(e, n.source);
  if (!(e.m & STATUS_ERROR))
    setPendingError(e, n.source, n);
}
function setPendingError(e, n, t) {
  if (!n) {
    if (e.T !== null)
      e.T.U = null;
    return;
  }
  const r = t instanceof NotReadyError && t.source === n ? t : e.T?.U;
  ext(e).U = r instanceof NotReadyError && r.source === n ? r : new NotReadyError(n);
}
function forEachDependent(e, n) {
  for (let t = e.o;t !== null; t = t.t)
    n(t.u, t);
}
function walkDependents(e, n) {
  const t = new NewSet;
  const visit = (e) => {
    const r = t.has(e);
    if (n(e, r) !== false && !r) {
      t.add(e);
      forEachDependent(e, visit);
    }
  };
  forEachDependent(e, visit);
}
function releaseIfSettledUnobserved(e) {
  if (e.X && e.l & CONFIG_AUTO_DISPOSE && !e.o && !(e.R & REACTIVE_ZOMBIE) && !(e.m & STATUS_PENDING))
    e.R & REACTIVE_IN_HEAP ? e.R |= REACTIVE_RELEASE_AFTER : unobserved(e);
}
function releaseSettledDependents(e) {
  let n;
  walkDependents(e, (e, t) => {
    if (!t && !e.o && e.l & CONFIG_AUTO_DISPOSE)
      (n ??= []).push(e);
  });
  if (n)
    for (const e of n)
      releaseIfSettledUnobserved(e);
}
function stageError(e, n, t) {
  if (!(e.l & CONFIG_HELD || t && e.R & REACTIVE_STAGED_READ && globalQueue.Y && !e.rr) || passLane)
    return false;
  clearPendingSources(e);
  if (e.T)
    e.T.fe = false;
  if (!((e.m &= STATUS_ERROR | STATUS_UNINITIALIZED) & STATUS_ERROR))
    setPendingError(e);
  e.ue = n instanceof StatusError ? n : new StatusError(e, n);
  e.l |= CONFIG_STAGED | CONFIG_STAGED_ERROR;
  settlePendingSource(e);
  schedule();
  return true;
}
function settleErroredDependents(e, n) {
  let t = false;
  walkDependents(e, (e, r) => {
    if (!r && e.T?.U === n) {
      enqueueSub(e);
      t = true;
    }
  });
  if (t)
    schedule();
}
function settlePendingSource(e, n = e) {
  removePendingSource(e, n);
  let t = false;
  let r;
  walkDependents(e, (o, s) => {
    if (s || n !== e && retryReaches(o, n) || !removePendingSource(o, n))
      return holdWorkHook && (o.l & CONFIG_VERDICT ? enqueueSub(o) : stageMarkHook(o, e)), false;
    o.ie = clock;
    const i = o.T?.se?.values().next().value;
    const f = o.m & STATUS_ERROR;
    if (i) {
      if (!f)
        setPendingError(o, i);
    } else {
      o.m &= ~STATUS_PENDING;
      if (!f)
        setPendingError(o);
      if (o.l & CONFIG_HELD && !(n.m & STATUS_PENDING))
        joinFuture(txOf(o));
      if (o.T?.fe) {
        enqueueSub(o);
        t = true;
      } else if (storeParkHook)
        o.rr?.st();
      if (o.T !== null)
        o.T.fe = false;
      if (!o.o && o.l & CONFIG_AUTO_DISPOSE)
        (r ??= []).push(o);
      stageMarkHook?.(o, e);
    }
  });
  if (r)
    for (const e of r)
      releaseIfSettledUnobserved(e);
  if (t)
    schedule();
}
function isThenable(e) {
  return e != null && typeof e === "object" && typeof e.then === "function";
}
function releaseFlightTeardown(e) {
  const n = e.T?.Se;
  if (n != null) {
    e.T.Se = null;
    n();
  }
}
function landBySetter(e, n, t, r, o) {
  try {
    t(n);
  } catch (e) {
    o(e);
    return false;
  }
  if (!(e.l & CONFIG_HELD)) {
    e.T.Te = null;
    e.l &= ~CONFIG_INPUTS_PUBLISHED;
  }
  if (r)
    landStatus(e, true);
  return true;
}
function handleAsync(e, n, t, r) {
  let o = false;
  let s = false;
  if (typeof n === "object" && n !== null) {
    untrack(() => {
      o = n[Symbol.asyncIterator];
      s = !o && isThenable(n);
    });
  }
  if (!s && !o) {
    if (e.T !== null) {
      e.T.Ee = null;
      if (holdWorkHook)
        e.l &= ~CONFIG_ASYNC;
    }
    e.Ie = false;
    return n;
  }
  ext(e).Ee = n;
  if (holdWorkHook)
    e.l |= CONFIG_ASYNC;
  e.T.ce = question || MAINLINE_QUESTION;
  e.T.se = undefined;
  let i;
  const handleError = (t) => {
    if (e.T?.Ee !== n)
      return;
    let o = t instanceof NotReadyError;
    if (o && e.Ie) {
      clearInFlight(e);
      parkLoadingWindow(e, t);
      e.ie = clock;
      return;
    }
    if (o || !stageError(e, t)) {
      notifyStatus(e, o ? STATUS_PENDING : STATUS_ERROR, t);
      if (!o)
        disposeChildren(e, false, true);
    }
    if (o)
      settlePendingSource(e);
    e.ie = clock;
    if (!o)
      releaseSettledDependents(e);
    r?.(t, o);
  };
  const asyncWrite = (r, o) => {
    if (e.T?.Ee !== n)
      return;
    if (e.R & REACTIVE_DIRTY && !(holdWorkHook && e.m & STATUS_UNINITIALIZED))
      return;
    const s = holdWorkHook && pendingNodes.some((e) => e.ue !== NOT_PENDING);
    const i = e.m & STATUS_UNINITIALIZED;
    landStatus(e);
    if (t) {
      if (!t(r, i, handleError))
        return;
    } else {
      setSignal(e, () => r);
    }
    if (e.ue === NOT_PENDING) {
      e.Ie = false;
      trimStaleDeps(e);
    }
    settlePendingSource(e);
    schedule();
    if (o || !s)
      flush();
    o?.();
  };
  const settleAutodispose = () => {
    if (e.l & CONFIG_AUTO_DISPOSE && !e.o && !(e.m & STATUS_PENDING)) {
      unobserved(e);
      return true;
    }
    return false;
  };
  const consumeIterator = (t, r) => {
    const o = t[Symbol.asyncIterator]();
    let s = false;
    let f = false;
    let u = !r;
    const close = () => {
      if (f)
        return;
      f = true;
      try {
        const e = o.return?.();
        if (isThenable(e))
          e.then(undefined, () => {});
      } catch {}
    };
    cleanup(close, r);
    ext(e).Se = close;
    const iterateOrRelease = () => {
      try {
        if (!settleAutodispose())
          iterate();
      } catch (e) {
        handleError(e);
      }
    };
    const iterate = () => {
      let t, r, l = false, a = false, S = true;
      const E = o.next();
      const c = isThenable(E) ? E : {
        then: (e) => void e(E)
      };
      c.then((r) => {
        if (S && u) {
          t = r;
          l = true;
          if (r.done)
            f = true;
        } else if (e.T?.Ee !== n) {
          return;
        } else if (!r.done) {
          s = true;
          asyncWrite(r.value, iterateOrRelease);
        } else {
          f = true;
          if (s) {
            schedule();
            flush();
          } else {
            asyncWrite(undefined);
          }
          settleAutodispose();
        }
      }, (t) => {
        if (S && u) {
          r = t;
          a = true;
        } else if (e.T?.Ee === n) {
          f = true;
          handleError(t);
          settleAutodispose();
        }
      });
      S = false;
      if (a) {
        f = true;
        handleError(r);
        if (u)
          throw r;
        return true;
      }
      if (l && !t.done) {
        i = t.value;
        s = true;
        return iterate();
      }
      return l && t.done;
    };
    const l = iterate();
    u = false;
    return s || l;
  };
  let f = null;
  const flattenIfIterable = (e, n) => {
    let t = false;
    if (typeof e === "object" && e !== null) {
      untrack(() => {
        t = e[Symbol.asyncIterator];
      });
    }
    if (!t)
      return false;
    i = undefined;
    const r = consumeIterator(e, n);
    if (!n)
      f = r;
    return true;
  };
  if (s) {
    let t = false, r = false, o, s = true;
    n.then((r) => {
      if (s) {
        i = r;
        t = true;
      } else {
        try {
          if (e.T?.Ee === n && !(e.R & REACTIVE_DISPOSED) && flattenIfIterable(r, e))
            return;
          asyncWrite(r);
        } catch (e) {
          handleError(e);
        }
        settleAutodispose();
      }
    }, (e) => {
      if (s) {
        o = e;
        r = true;
      } else {
        handleError(e);
        settleAutodispose();
      }
    });
    s = false;
    if (r) {
      handleError(o);
      throw o;
    } else if (!t) {
      f = false;
    } else if (!flattenIfIterable(i)) {
      e.Ie = false;
    }
  }
  if (o)
    flattenIfIterable(n);
  if (f !== null) {
    if (!f) {
      if (e.Ie)
        return e.le;
      throw new NotReadyError(context);
    }
    e.Ie = false;
  }
  return i;
}
function clearStatus(e, n = false) {
  if (e.T?.se)
    clearPendingSources(e);
  if (e.T?.fe)
    e.T.fe = false;
  e.m = n ? 0 : e.m & STATUS_UNINITIALIZED;
  if (e.T?.U)
    setPendingError(e);
  const t = statusNotifierOf(e);
  if (t)
    t.call(e);
}
function landStatus(e, n = false) {
  const t = e.T?.se;
  if (t && (t.delete(e), t.size)) {
    e.T.fe = false;
    if (n)
      e.m = STATUS_PENDING;
    setPendingError(e, t.values().next().value);
  } else
    clearStatus(e, n);
}
function notifyStatus(e, n, t) {
  if (n === STATUS_ERROR && !(t instanceof StatusError) && !(t instanceof NotReadyError))
    t = new StatusError(e, t);
  const r = n === STATUS_PENDING && t instanceof NotReadyError && t.source;
  if (r) {
    if (e.m & STATUS_ERROR)
      e.T.Te = e.T.U;
    addPendingSource(e, r);
  } else
    clearPendingSources(e);
  e.m = n | (n === STATUS_ERROR ? e.m & (STATUS_UNINITIALIZED | STATUS_NO_VALUE) ? STATUS_NO_VALUE : 0 : n === STATUS_PENDING && e.m & STATUS_NO_VALUE ? STATUS_UNINITIALIZED : e.m & STATUS_UNINITIALIZED);
  if (r)
    setPendingError(e, r, t);
  else
    ext(e).U = t;
  if (guessing && n === STATUS_PENDING && e.l & CONFIG_GUESS) {
    if (passLane === null)
      joinFuture(e.R & REACTIVE_REASK ? null : txOf(e)._parent);
    return;
  }
  const o = statusNotifierOf(e);
  if (o) {
    o.call(e);
    return;
  }
  propagateStatus(e, n, t);
}
function propagateStatus(e, n, t) {
  const r = n === STATUS_PENDING && t instanceof NotReadyError && t.source;
  forEachDependent(e, (o, s) => {
    o.ie = clock;
    if (o.l & CONFIG_REDERIVE || holdWorkHook && (o.l & CONFIG_VERDICT || r && o.l & CONFIG_STAGED_ERROR) && !(r && holdWorkHook(o, e)) || n === STATUS_PENDING && s.Ne !== o.de) {
      if (n !== STATUS_PENDING && removePendingSource(o, e))
        settlePendingSource(o, e);
      enqueueSub(o);
      schedule();
      return;
    }
    if (r && o.T?.se?.has(r)) {
      if (passLane === null && (o.l & (CONFIG_HELD | CONFIG_OVERRIDE)) === CONFIG_HELD && globalQueue.Y && !freshHook?.(o, r.ie === clock))
        joinFuture(txOf(o));
      return;
    }
    if (r || n !== STATUS_PENDING && (o.T?.U !== t || o.T?.se)) {
      if (laneStageHook && passLane !== null)
        laneStageHook(o, passLane, true, e);
      else {
        queuePendingNode(o);
        if (n === STATUS_PENDING && (o.l & (CONFIG_HELD | CONFIG_OVERRIDE)) === CONFIG_HELD && !o.i)
          if (guessing && o.m & STATUS_PENDING && reasks(o))
            unhold(o);
          else
            joinFuture(txOf(o));
      }
      notifyStatus(o, n, t);
      o.rr?.st(n, t);
    }
  });
}

// node_modules/@solidjs/signals/dist/prod/core/core.js
GlobalQueue._e = (e) => {
  if (e.i === EFFECT_TRACKED) {
    deleteFromHeap(e, dirtyQueue);
    e.Ae = true;
    globalQueue.enqueue(EFFECT_USER, e.Z);
  } else if (e.R & REACTIVE_ZOMBIE && !(e.R & REACTIVE_LANE_DIRTY))
    deferZombie(e);
  else if (laneStageHook && e.R & REACTIVE_ZOMBIE && laneFrameMember(e)) {
    deleteFromHeap(e, dirtyQueue);
    e.R &= -65540;
  } else if (!(laneAdoptHook && e.T?.He && laneAdoptHook(e, 1)))
    recompute(e);
};
function laneFrameMember(e) {
  let t = e._parent;
  while (t.R & REACTIVE_ZOMBIE)
    t = t._parent;
  return (t.l & (CONFIG_OVERRIDE | CONFIG_GUESS)) === CONFIG_OVERRIDE || t.i && t.T?.Re?.P;
}
GlobalQueue.Ce = disposeChildren;
var tracking = false;
var context = null;
var snapshotCaptureActive = false;
var laneRoot;
var snapshotSources = null;
function ownerInSnapshotScope(e) {
  while (e) {
    if (e.Oe)
      return true;
    e = e._parent;
  }
  return false;
}
function recompute(e, t = false) {
  bumpNotifyEpoch();
  const n = e.i;
  let o;
  let E = NOT_PENDING;
  const s = passLane;
  const r = laneRoot;
  const l = laneStageHook && (laneRoot = t && (s || r));
  if (laneAdoptHook && !t && e.T) {
    const t = e.T.He;
    if (t ? t !== e.T.Ee && (e.T.He = undefined, 1) : e.l & CONFIG_OVERRIDE && !(e.R & REACTIVE_LANE_DIRTY))
      laneAdoptHook(e, 2);
  }
  if (laneStageHook) {
    const n = t ? creatorPass(context) : null;
    const o = n?.R | 0;
    if (o & REACTIVE_PROBED || n && (n.l & CONFIG_MOUNT_AHEAD && n.m & STATUS_UNINITIALIZED || n.i === EFFECT_RENDER && n._ && hasDep(n, (e) => e.l & CONFIG_VERDICT, n._)))
      e.l |= CONFIG_MOUNT_AHEAD;
    setPassLane((e.R & REACTIVE_LANE_DIRTY || (e.l & (CONFIG_OVERRIDE | CONFIG_GUESS)) === CONFIG_OVERRIDE) && e.T?.Re?.P ? e.T.Re : s?._parent.Pe != s && o & REACTIVE_RECOMPUTING_DEPS ? s : null);
  }
  const a = e.l & CONFIG_STAGED_ERROR;
  let i;
  if (!t) {
    deleteFromHeap(e, dirtyQueue);
    if (laneStageHook && !n && (e.m & STATUS_PENDING || (e.l & (CONFIG_ASYNC | CONFIG_OWN_PROBE | CONFIG_HELD)) === (CONFIG_ASYNC | CONFIG_HELD)))
      e.l &= ~CONFIG_VERDICT;
    if (e.T !== null) {
      e.T.Ee = null;
      releaseFlightTeardown(e);
    }
    if (e.l & CONFIG_HELD) {
      const t = txOf(e);
      if (t.P || e.l & CONFIG_LAGS)
        ;
      else if (!(e.l & (CONFIG_VERDICT | EFFECT_RENDER << 23)) || observeFlightHook && !(e.l & EFFECT_RENDER << 23) && bornInto(e, t))
        joinPassTx(t, freshHook?.(e, e.m & STATUS_UNINITIALIZED));
      else if (t !== flushTransaction && !(e.m & STATUS_UNINITIALIZED || e.l & CONFIG_HELD_FRAME)) {
        if ((E = e.ue) !== NOT_PENDING)
          insertSubs(e);
        e.ue = NOT_PENDING;
        e.l &= ~CONFIG_HELD;
      }
    }
    if (n === EFFECT_TRACKED || e.l & CONFIG_STAGED) {
      const t = deferredReleases;
      deferReleases(o = []);
      disposeChildren(e);
      deferReleases(t);
    } else if (e.pe !== null || e.ke !== null)
      parkChildren(e);
    if (passHook) {
      i = e.C !== null;
      if (e.T !== null && (e.l & CONFIG_STAGED_ERROR || e.T.Ft !== undefined))
        passHook(e);
    }
    if (e.l & CONFIG_STAGED_ERROR) {
      e.ue = NOT_PENDING;
      e.l ^= CONFIG_STAGED_ERROR;
    }
  }
  const I = e.m & STATUS_UNINITIALIZED;
  const _ = e.m & STATUS_ERROR && e.T?.U;
  const N = (e.m & STATUS_PENDING) !== 0;
  const u = N && e.T?.se;
  const f = e.T?.se?.has(e);
  let T = false;
  let S = (e.R & REACTIVE_REASK) !== 0 && !(e.T !== null && !e.T.Ve && (e.m & STATUS_PENDING || e.ue !== NOT_PENDING && !e.T.Ht && !(e.R & REACTIVE_MANUAL_WRITE)));
  const A = context;
  context = e;
  e._ = null;
  e.de++;
  const c = e.R & REACTIVE_RELEASE_AFTER;
  e.R = REACTIVE_RECOMPUTING_DEPS | e.R & (REACTIVE_ZOMBIE | REACTIVE_REASK);
  e.ie = clock;
  let R = e.ue !== NOT_PENDING ? e.ue : e.le;
  let C = e.he;
  let O = false;
  let d = false;
  let D = tracking;
  tracking = true;
  try {
    if (e.l & CONFIG_SYNC) {
      R = e.X(R);
      if (e.T !== null)
        e.T.Ee = null;
      e.Ie = false;
    } else {
      const t = e.T?.Ee;
      const n = e.X(R);
      const o = typeof n === "object" && n !== null;
      const E = e.T?.Ee !== t;
      if (false)
        ;
      R = E || !o ? n : handleAsync(e, n);
      if (!E && !o) {
        if (e.T !== null) {
          e.T.Ee = null;
          if (holdWorkHook)
            e.l &= ~CONFIG_ASYNC;
        }
        e.Ie = false;
      }
    }
    if ((e.m !== 0 || e.T !== null) && !(laneServedHook && e.m & STATUS_PENDING && laneServedHook(e, null, true)))
      clearStatus(e, t);
  } catch (t) {
    const n = t instanceof NotReadyError;
    if (holdWorkHook && (!n || e.Ie))
      e.l &= ~CONFIG_ASYNC;
    if (n && e.Ie) {
      parkLoadingWindow(e, t);
    } else {
      if (n || !(T = stageError(e, t, true))) {
        if (n)
          ext(e).fe = true;
        notifyStatus(e, n ? STATUS_PENDING : STATUS_ERROR, t);
        if (n && f && !e.T?.Ee)
          settlePendingSource(e);
      }
      if ((n || T) && u) {
        for (const t of u)
          if (t !== e && (t.R & REACTIVE_DISPOSED || !(e.T?.se?.has(t) && (t.m & STATUS_PENDING || retryReaches(e, t)))))
            settlePendingSource(e, t);
      }
    }
  } finally {
    tracking = D;
    if (laneStageHook)
      laneRoot = r;
    O = (e.R & REACTIVE_MISSED_WAKE) !== 0;
    d = !!(e.R & (l ? s || n || !(e.m & STATUS_PENDING) ? REACTIVE_JOINED | REACTIVE_STAGED_READ : 0 : REACTIVE_JOINED));
    if (observeFlightHook)
      e.l = e.l & 1073709055 | e.R & REACTIVE_PROBED | (e.R & REACTIVE_WINDOW) << 9 | (e.R & REACTIVE_AHEAD) << 11;
    e.R = e.R & (REACTIVE_ZOMBIE | REACTIVE_DISPOSED | REACTIVE_FRAME_READ | REACTIVE_STAGED_READ | REACTIVE_LANE_READ | REACTIVE_SCREEN_READ | REACTIVE_PROBE_UNANSWERED) | (t ? e.R & REACTIVE_SNAPSHOT_STALE : 0);
    context = A;
    if (o)
      for (const e of o)
        releaseIfSettledUnobserved(e);
    if (i && !S && e.m & STATUS_PENDING)
      S = !!passHook(e, 1);
    if (e.T !== null)
      e.T.Ve = S && (e.m & STATUS_PENDING) !== 0;
  }
  if (e.R & REACTIVE_DISPOSED) {
    clearDeps(e);
    clearInFlight(e);
    if (laneStageHook)
      setPassLane(s);
    return;
  }
  let p = !laneStageHook ? null : passLane;
  const G = !!e.T?.U || T;
  if (laneStageHook && p !== null) {
    if (laneStageHook(e, p, t, G))
      setPassLane(p);
    else
      p = null;
  }
  if (!G) {
    const o = e.ue === NOT_PENDING;
    const E = !o ? e.ue : e.le;
    const s = flushTransaction ?? passTx;
    const r = o && I && !n || !!e.T?.Te || !!(_ && s) || !!a || p !== null && e._parent?.l & CONFIG_HELD || !isSame(e, E, R);
    if (n && r && !(e.R & REACTIVE_SCREEN_READ && !e.Ae && Object.is(e.ge, R)) && o) {
      e.Ae = !e.T?.U;
      if (!t)
        globalQueue.enqueue(n, e.W ??= GlobalQueue.q.bind(null, e), p);
    }
    if (laneOutcomeHook && !t && p === null && e.l & CONFIG_GUESS && laneOutcomeHook(e, R, G))
      ;
    else if (G)
      ;
    else if (r) {
      if (p !== null) {
        if (n && e.ue === NOT_PENDING)
          e.le = R;
        else
          e.ue = R;
        if (t && !n)
          e.m |= STATUS_UNINITIALIZED;
      } else if (t ? !(s !== null && (d || creatorPass(A)?.R & REACTIVE_JOINED)) : n && e.ue === NOT_PENDING) {
        e.le = R;
      } else {
        e.ue = R;
        if (_)
          e.T.Te = _;
        if (t) {
          holdNode(e, s);
          e.m |= STATUS_UNINITIALIZED;
          freshHook?.(e, !l && flushTransaction);
        }
      }
      if (e.o !== null)
        p !== null ? laneDirty(e, p) : insertSubs(e);
    } else if (e.he != C) {
      for (let t = e.o;t !== null; t = t.t)
        insertIntoHeapHeight(t.u, dirtyQueue);
    }
    if (!r && !e.T?.U) {
      if (_)
        settleErroredDependents(e, _);
      if (u) {
        for (const t of u)
          if (t !== e)
            settlePendingSource(e, t);
      }
    }
    if (f && !(e.m & (STATUS_PENDING | STATUS_UNINITIALIZED)))
      settlePendingSource(e);
  }
  if (t && p === null && d && e.m & STATUS_PENDING) {
    const t = flushTransaction ?? passTx;
    t && !t.P && (n && freshHook?.(e) === CAUGHT_REARMED || holdNode(e, t));
  }
  if (!e.T?.U && (p !== null || e.ue === NOT_PENDING) && !(n && e.Ae)) {
    if (t || n === EFFECT_TRACKED)
      trimStaleDeps(e);
    else
      heldTrim(e);
  }
  if (e.ue !== NOT_PENDING || e.T !== null && (e.T.me !== null || e.T.Le !== null) || (e.m & (STATUS_PENDING | STATUS_UNINITIALIZED)) !== 0 && (!t || (e.m & STATUS_PENDING) !== 0)) {
    e.l |= CONFIG_STAGED;
    if (p === null)
      queuePendingNode(e);
  }
  if (laneStageHook)
    setPassLane(s);
  if (O) {
    enqueueSub(e);
    schedule();
  }
  if (keepReadersHook && E !== NOT_PENDING && Object.is(R, E))
    keepReadersHook(e);
  if (c)
    releaseIfSettledUnobserved(e);
}
function updateIfNecessary(e) {
  if (e.R & (REACTIVE_RECOMPUTING_DEPS | REACTIVE_DISPOSED))
    return;
  if (e.R & REACTIVE_CHECK) {
    for (let t = e.C;t; t = t.G) {
      const n = t.S;
      if (n.X) {
        updateIfNecessary(n);
      }
      if (e.R & REACTIVE_DIRTY) {
        break;
      }
    }
  }
  if (e.R & REACTIVE_DIRTY || e.m & STATUS_PENDING && e.T?.U && e.ie < clock && !e.T?.Ee) {
    recompute(e);
  }
  e.R = e.R & (REACTIVE_SNAPSHOT_STALE | REACTIVE_IN_HEAP | REACTIVE_IN_HEAP_HEIGHT | REACTIVE_ZOMBIE | REACTIVE_DISPOSED | REACTIVE_MANUAL_WRITE | REACTIVE_FRAME_READ | REACTIVE_STAGED_READ | REACTIVE_LANE_READ | REACTIVE_SCREEN_READ | REACTIVE_PROBE_UNANSWERED);
}
function computed(e, t) {
  const n = t?.transparent ?? false;
  const o = t !== null && typeof t === "object" && "loadingValue" in t;
  const E = {
    id: inheritId(t, n, context),
    l: (n ? CONFIG_TRANSPARENT : 0) | (t?.ownedWrite ? CONFIG_OWNED_WRITE : 0) | (!context || t?.lazy ? CONFIG_AUTO_DISPOSE : 0) | (t?.sync ? CONFIG_SYNC : 0) | (t?.ae ? CONFIG_NO_SNAPSHOT : 0) | (t?.xe ?? 0) | (snapshotCaptureActive && ownerInSnapshotScope(context) ? CONFIG_IN_SNAPSHOT_SCOPE : 0),
    ye: t?.equals ?? isEqual,
    ke: null,
    A: context?.A ?? defaultContext,
    be: 0,
    X: e,
    le: o ? t.loadingValue : undefined,
    he: 0,
    ve: undefined,
    We: null,
    C: null,
    _: null,
    de: 0,
    o: null,
    Ze: null,
    _parent: context,
    Ge: null,
    Me: null,
    pe: null,
    R: t?.lazy ? REACTIVE_LAZY : REACTIVE_NONE,
    m: o ? 0 : STATUS_UNINITIALIZED,
    ie: clock,
    ue: NOT_PENDING,
    we: -1,
    Ie: o,
    T: null
  };
  if (t?.unobserved)
    ext(E).Ye = t.unobserved;
  setupComputedNode(E, t);
  return E;
}
function ext(e) {
  return e.T ??= {
    Ee: null,
    Se: null,
    U: undefined,
    fe: undefined,
    se: undefined,
    Ye: undefined,
    De: undefined,
    me: null,
    Le: null,
    Re: null,
    Ve: false,
    je: NOT_PENDING,
    Be: -1,
    ce: 0,
    Ue: false,
    I: 0,
    Te: null
  };
}
var adopter = null;
function joinPass(e, t) {
  if (observeFlightHook && !flushTransaction)
    adopter = e, adopted.length = 0;
  e.R |= REACTIVE_JOINED;
  if (t.m & STATUS_UNINITIALIZED || e.i !== EFFECT_RENDER)
    joinPassTx(txOf(t), !e.i && e.m & STATUS_UNINITIALIZED || freshHook?.(e));
}
function frameRead(e, t) {
  const n = observeFlightHook && e.l & CONFIG_VERDICT;
  const o = laneStageHook && passLane !== null;
  if (laneStageHook && e.l & CONFIG_MOUNT_AHEAD && e.m & STATUS_UNINITIALIZED && (!o || t.m & STATUS_PENDING)) {
    joinPass(e, t);
    return false;
  }
  if (!(n && holdStagingHook(e, t)) && !((!o || e.m & STATUS_UNINITIALIZED && t.m & STATUS_PENDING) && !n && (!(e.l & EFFECT_RENDER << 23) || t.l & CONFIG_INPUTS_PUBLISHED))) {
    const E = txOf(t);
    if (o && passLane.over && resolveTx(passLane.over) === E && !n)
      return false;
    if (!(!o && E === flushTransaction && !n || bornInto(e, E))) {
      staleReader(e, E);
      if (o || n)
        laneServedHook(e, t);
      return true;
    }
  }
  joinPass(e, t);
  return false;
}
function bornInto(e, t) {
  return (e.m & STATUS_UNINITIALIZED || e.l & CONFIG_HELD_FRAME) && e.l & CONFIG_HELD && txOf(e) === t;
}
function hasDep(e, t, n) {
  for (let o = e.C;o !== null; o = o === n ? null : o.G)
    if (t(o.S))
      return 1;
}
var fresh;
function readsFresh(e, t) {
  return t.ue !== NOT_PENDING && e.l & CONFIG_VERDICT && !hasDep(e, (e) => e === t);
}
function creatorPass(e) {
  return e !== null && e.Qe ? e.Ke : e;
}
function parkChildren(e) {
  markDisposal(e);
  const t = ext(e);
  t.Le = e.ke;
  t.me = e.pe;
  e.ke = null;
  e.pe = null;
  e.be = 0;
}
function createEffectNode(e, t, n, o, E) {
  const s = E?.transparent ?? false;
  const r = {
    id: inheritId(E, s, context),
    l: o << 23 | (s ? CONFIG_TRANSPARENT : 0) | (E?.ownedWrite ? CONFIG_OWNED_WRITE : 0) | (E?.sync ? CONFIG_SYNC : 0) | (E?.xe ?? 0) | (snapshotCaptureActive && ownerInSnapshotScope(context) ? CONFIG_IN_SNAPSHOT_SCOPE : 0),
    ye: false,
    ke: null,
    A: context?.A ?? defaultContext,
    be: 0,
    X: e,
    le: undefined,
    he: 0,
    ve: undefined,
    We: null,
    C: null,
    _: null,
    de: 0,
    o: null,
    Ze: null,
    _parent: context,
    Ge: null,
    Me: null,
    pe: null,
    R: REACTIVE_LAZY,
    m: STATUS_UNINITIALIZED,
    ie: clock,
    ue: NOT_PENDING,
    we: -1,
    Ie: false,
    Ae: false,
    ge: undefined,
    qe: t,
    Je: n,
    ze: undefined,
    i: o,
    T: null
  };
  if (E?.unobserved)
    ext(r).Ye = E.unobserved;
  setupComputedNode(r, lazyOptions);
  return r;
}
var effectStatusNotify = null;
function setEffectStatusNotify(e) {
  effectStatusNotify = e;
}
function statusNotifierOf(e) {
  return e.i ? effectStatusNotify : null;
}
var lazyOptions = {
  lazy: true
};
function setupComputedNode(e, t) {
  e.We = e;
  const n = context?.Qe ? context.Ke : context;
  if (context)
    linkChild(context, e);
  if (n)
    e.he = n.he + 1;
  wireExternalSourceHook?.(e);
  !t?.lazy && recompute(e, true);
  if (snapshotCaptureActive && !t?.lazy) {
    if (!(e.m & STATUS_PENDING) && !(e.l & CONFIG_NO_SNAPSHOT))
      takeSnapshot(e, e.le);
  }
}
function signal(e, t) {
  const n = {
    ye: t?.equals ?? isEqual,
    l: (t?.ownedWrite ? CONFIG_OWNED_WRITE : 0) | (t?.ae ? CONFIG_NO_SNAPSHOT : 0),
    le: e,
    o: null,
    Ze: null,
    ie: clock,
    ue: NOT_PENDING,
    we: -1,
    T: null
  };
  if (t?.unobserved)
    ext(n).Ye = t.unobserved;
  if (snapshotCaptureActive && !(n.l & CONFIG_NO_SNAPSHOT))
    takeSnapshot(n, e);
  return n;
}
function isEqual(e, t) {
  return e === t;
}
function slotSignal(e, t, n, o, E) {
  const s = {
    ye: t,
    l: CONFIG_OWNED_WRITE | CONFIG_SLOT_NODE,
    le: e,
    o: null,
    Ze: null,
    ie: clock,
    ue: NOT_PENDING,
    we: -1,
    T: null,
    O: n,
    Xe: o,
    acc: E,
    px: undefined,
    pxv: undefined
  };
  return s;
}
var verdict = null;
function untrack(e, t) {
  const n = tracking;
  tracking = false;
  try {
    if (externalUntrackHook)
      return externalUntrackHook(e);
    return e();
  } finally {
    tracking = n;
  }
}
var refOwner = 0;
function runRefCallback(e) {
  const t = refOwner;
  refOwner = context;
  try {
    if (false)
      ;
    else
      untrack(e);
  } finally {
    refOwner = t;
  }
}
var spectating = false;
function prepareComputed(e, t) {
  if (e.R & REACTIVE_LAZY) {
    e.R &= ~REACTIVE_LAZY;
    recompute(e, true);
  } else if (e.R & REACTIVE_DISPOSED) {
    if (e.l & CONFIG_AUTO_DISPOSE) {
      const t = e._parent;
      if (t !== null) {
        if (t.R & REACTIVE_DISPOSED) {
          e.l &= ~CONFIG_AUTO_DISPOSE;
          return;
        }
        if (!(e.R & REACTIVE_ZOMBIE))
          linkChild(t, e);
      }
      recompute(e, true);
    }
  }
}
function readerSeesCommitted(e, t) {
  return !t || e.ue === NOT_PENDING || t.l & CONFIG_CHILDREN_FORBIDDEN;
}
var unflushedStaged = false;
function markUnflushedStaged() {
  unflushedStaged = true;
}
function unflushedValue(e) {
  if (globalQueue.Y || e.ue === NOT_PENDING || e.l & CONFIG_PROMOTED)
    return NOT_PENDING;
  if (e.l & CONFIG_HELD)
    return e.T.Be === clock ? e.T.je : NOT_PENDING;
  return e.le;
}
function stashFlushed(e) {
  const t = e.T;
  if (t.Be !== clock) {
    if (revertHook)
      heldRewrites.push(e);
    t.je = e.ue;
    t.Be = clock;
    unflushedStaged = true;
  }
}
var promotedWrites = [];
function markLateLinker(e) {
  e.R |= REACTIVE_MISSED_WAKE;
  return true;
}
function resyncUnflushedCompanions() {
  unflushedStaged = false;
  if (promotedWrites.length !== 0) {
    for (const e of promotedWrites)
      e.l &= ~CONFIG_PROMOTED;
    promotedWrites.length = 0;
  }
}
function pullComputed(e, t) {
  if (e.he >= dirtyQueue.Fe || e.R & REACTIVE_CHECK) {
    markNode(t);
    markHeap(dirtyQueue);
    updateIfNecessary(e);
  } else if (t.l & CONFIG_FRESH_READ)
    updateIfNecessary(e);
  const n = e.he;
  if (e._parent === t)
    e.R |= REACTIVE_OWNER_READS;
  else if (n >= t.he)
    liftOwned(t, t.he = n + 1);
}
function servesStaged(e, t, n) {
  return passLane === null && e.m & n.m & STATUS_UNINITIALIZED && t.ue !== NOT_PENDING && !(t.l & (CONFIG_HELD | CONFIG_STAGED_ERROR)) && !e.i && (e.R & REACTIVE_MISSED_WAKE || e.ue === NOT_PENDING && e.T?.$e !== clock && (!(e.m & STATUS_PENDING) || e.T?.se?.delete(n.T.U.source)) && (ext(e).$e = clock, e.R |= REACTIVE_MISSED_WAKE));
}
function heldRead() {
  return context.R & REACTIVE_FRAME_READ;
}
function read(e) {
  let t = context;
  if (t?.Qe)
    t = t.Ke;
  if (verdict !== null) {
    return verdict(e, t);
  }
  if (typeof e.X === "function")
    prepareComputed(e);
  if (!e.X && e.T?.De === undefined && !snapshotCaptureActive && (!unflushedStaged || e.ue === NOT_PENDING) && !(e.l & CONFIG_OVERRIDE) && true) {
    if (t) {
      if (laneStageHook)
        fresh = tracking && readsFresh(t, e);
      if (tracking)
        link(e, t);
      if (e.l & CONFIG_HELD && !(t.l & CONFIG_CHILDREN_FORBIDDEN)) {
        if (frameRead(t, e)) {
          return e.le;
        }
      }
    }
    if (!t || e.ue === NOT_PENDING || t.l & CONFIG_CHILDREN_FORBIDDEN) {
      return e.le;
    }
    const n = e.ue === e.le && Object.is(e.ue, e.le);
    if (n || (observeFlightHook && t.l & CONFIG_VERDICT || laneStageHook && passLane?.folded) && stagedScreen(t, e)) {
      return e.le;
    }
    stagedRead(t);
    return e.ue;
  }
  let n = false;
  let o;
  if (t) {
    if (laneStageHook)
      fresh = tracking && readsFresh(t, e);
    if (tracking) {
      o = link(e, t);
      if (e.X) {
        pullComputed(e, t);
        if (observeFlightHook && (t.m & STATUS_UNINITIALIZED ? t.l & CONFIG_HELD || flushTransaction : t.l & CONFIG_HELD_FRAME)) {
          if (t.i === EFFECT_RENDER && e.l & CONFIG_VERDICT && !(e.m & (STATUS_PENDING | STATUS_UNINITIALIZED)))
            t.R |= REACTIVE_AHEAD;
          if ((e.l & (CONFIG_VERDICT | CONFIG_FRAME | CONFIG_ASYNC | CONFIG_OWN_PROBE)) === CONFIG_VERDICT && !(t.l & CONFIG_ASYNC)) {
            const n = resolveTx(t.l & CONFIG_HELD ? txOf(t) : flushTransaction), o = ext(e);
            if (o.Dt !== n) {
              o.Dt = n;
              recompute(e);
            }
          }
        }
        if (observeFlightHook && !t.i)
          t.R |= e.l & CONFIG_VERDICT & (e.m & STATUS_PENDING && (t.l & CONFIG_STAGED || t.m & STATUS_UNINITIALIZED) ? t.l : -1);
      }
    }
    if (e.l & CONFIG_HELD && !(e.l & CONFIG_OVERRIDE) && !(t.l & CONFIG_CHILDREN_FORBIDDEN)) {
      if (e.m & STATUS_UNINITIALIZED)
        joinPass(t, e);
      else
        n = frameRead(t, e);
    }
  }
  if (laneReadHook && e.l & CONFIG_OVERRIDE) {
    const n = laneReadHook(t, e);
    if (n !== NOT_PENDING)
      return n;
  }
  if (snapshotCaptureActive && t && t.l & CONFIG_IN_SNAPSHOT_SCOPE) {
    const n = e.T?.De;
    if (n !== undefined && !(e.m & STATUS_ERROR)) {
      const o = n === NO_SNAPSHOT ? undefined : n;
      const E = e.ue !== NOT_PENDING ? e.ue : e.le;
      if (E !== o && (context !== refOwner || tracking))
        t.R |= REACTIVE_SNAPSHOT_STALE;
      return o;
    }
  }
  if (laneStageHook && e.m & STATUS_PENDING && !n && !(e.l & CONFIG_OVERRIDE) && !(e.m & STATUS_UNINITIALIZED)) {
    if (t !== null && t.l & CONFIG_VERDICT && !(t.l & CONFIG_MOUNT_AHEAD && t.m & STATUS_UNINITIALIZED))
      n = observeFlightHook(t, e);
    else if (passLane !== null && (!(t?.m & STATUS_UNINITIALIZED) || bornOfLaneRerun(t)))
      n = laneServedHook(t, e, true);
  }
  if (e.m & STATUS_PENDING && !n) {
    if (t) {
      if (!(t.l & CONFIG_CHILDREN_FORBIDDEN || refOwner !== 0 && !tracking) || e.m & STATUS_UNINITIALIZED) {
        if (observeFlightHook && servesStaged(t, e, e)) {
          return e.ue;
        }
        if (!tracking && !spectating && e !== t)
          link(e, t);
        throw e.T?.U;
      }
    } else if (e.m & STATUS_UNINITIALIZED) {
      throw e.T?.U;
    }
  }
  if (e.X && e.m & STATUS_ERROR) {
    if (o && e.ie < clock && !(e.R & REACTIVE_ZOMBIE)) {
      recompute(e);
      return read(e);
    }
    if (!n && e.l & CONFIG_STAGED_ERROR)
      serve(e, t);
    throw e.T?.U;
  }
  if (n || !t)
    throwShown(e);
  const E = serve(e, n ? null : t);
  if (!t && typeof e.X === "function" && e.l & CONFIG_AUTO_DISPOSE && !(e.m & STATUS_PENDING) && !e.o) {
    dormantNodes.add(e);
    schedule();
  }
  return E;
}
function bornOfLaneRerun(e) {
  const t = e._parent;
  return passLane._parent?.Pe !== passLane && t?.X && !(t.m & STATUS_UNINITIALIZED | t.l & CONFIG_FRAME);
}
function throwShown(e) {
  if (e.T?.Te) {
    throw e.T.Te;
  }
}
function serve(e, t) {
  if (e.ue !== NOT_PENDING && e.m & STATUS_UNINITIALIZED && (!t || spectating || t.l & CONFIG_CHILDREN_FORBIDDEN)) {
    if (refOwner !== 0) {
      const t = creatorPass(context);
      if (t && e.l & CONFIG_HELD && bornInto(t, txOf(e))) {
        return e.ue;
      }
    }
    throw new NotReadyError(null);
  }
  const n = t && unflushedStaged ? unflushedValue(e) : NOT_PENDING;
  if (n !== NOT_PENDING) {
    markLateLinker(t);
    return n;
  }
  if (readerSeesCommitted(e, t) || observeFlightHook && t.l & CONFIG_VERDICT && !(e.m & STATUS_UNINITIALIZED) && stagedScreen(t, e) && !throwShown(e)) {
    return e.le;
  }
  stagedRead(t, e);
  if (e.l & CONFIG_STAGED_ERROR) {
    throw e.ue;
  }
  return e.ue;
}
function stagedRead(e, t) {
  if (!(t?.m & STATUS_UNINITIALIZED)) {
    if (laneServedHook && passLane !== null)
      laneServedHook(e, null);
    e.R |= REACTIVE_STAGED_READ;
    if (laneSeamsHook && (passLane !== null || e.i && e.l & CONFIG_VERDICT))
      stagedReaders.push(e);
  }
}
function stagedScreen(e, t) {
  if (flushTransaction === null || bornInto(e, flushTransaction) || (t?.l & (CONFIG_HELD | CONFIG_OVERRIDE)) === CONFIG_HELD || observeFlightHook && holdStagingHook(e, t))
    return false;
  if (laneStageHook && t && fresh && passLane && e.R >> WINDOW_KINDS != 1)
    passLane.Gt = 1;
  staleReader(e, flushTransaction);
  return true;
}
function notePromotedWrite(e) {
  if (globalQueue.Y || e.l & CONFIG_PROMOTED)
    return;
  e.l |= CONFIG_PROMOTED;
  promotedWrites.push(e);
}
function captureWriteSnapshot(e, t) {
  if (e.l & CONFIG_NO_SNAPSHOT || e.X !== undefined || e.T?.De !== undefined)
    return;
  takeSnapshot(e, t);
}
function takeSnapshot(e, t) {
  ext(e).De = t === undefined ? NO_SNAPSHOT : t;
  e.l |= CONFIG_HAS_SNAPSHOT;
  snapshotSources.add(e);
}
var writeHook = null;
function isSame(e, t, n) {
  if (e.ye === isEqual)
    return t === n;
  try {
    return e.ye && e.ye(t, n);
  } catch (t) {
    if (!(t instanceof NotReadyError))
      return notifyStatus(e, STATUS_ERROR, t), true;
  }
}
function setSignal(e, t) {
  if (writeHook !== null)
    writeHook(e);
  const n = e.ue === NOT_PENDING ? e.le : e.ue;
  if (typeof t === "function")
    t = t(n);
  if (laneWriteHook && e.l & CONFIG_OVERRIDE)
    return laneWriteHook(e, t);
  if (e.l & CONFIG_HELD)
    joinFuture(txOf(e));
  const o = observeFlightHook ? e.ye !== isEqual : null;
  const E = !!(e.m & STATUS_UNINITIALIZED) || !!e.T?.Te || (o === false ? n !== t : !isSame(e, n, t));
  if (!E)
    return t;
  if (snapshotCaptureActive)
    captureWriteSnapshot(e, n);
  const s = e.ue !== NOT_PENDING;
  if (!s)
    queuePendingNode(e);
  else if (e.l & CONFIG_HELD && !globalQueue.Y)
    stashFlushed(e);
  e.ue = o && s && !(e.m & STATUS_UNINITIALIZED || e.T?.Te) && isSame(e, e.le, t) ? e.le : t;
  if (context !== null)
    notePromotedWrite(e);
  if (e.X !== undefined)
    e.ie = clock;
  if (s && e.we === notifyEpoch)
    return t;
  insertSubs(e);
  schedule();
  return t;
}
function setMemo(e, t) {
  const n = e.l & CONFIG_HELD && !(e.R & REACTIVE_MANUAL_WRITE) && txOf(e) !== flushTransaction;
  if (n && typeof t === "function") {
    const n = t(e.le);
    t = () => n;
  }
  if (e.m & STATUS_ERROR) {
    e.T.Te = e.T.U;
    notifyStatus(e, STATUS_NONE);
  }
  t = setSignal(e, t);
  e.l &= ~CONFIG_STAGED_ERROR;
  if (n) {
    e.R = e.R & ~REACTIVE_CHECK | REACTIVE_DIRTY;
    insertIntoHeap(e, dirtyQueue);
    schedule();
  } else if (e.ue !== NOT_PENDING)
    e.R |= REACTIVE_MANUAL_WRITE;
  return t;
}
function runWithOwner(e, t, n) {
  const o = context;
  const E = tracking;
  context = e;
  tracking = false;
  try {
    return n === undefined ? t() : t(n);
  } finally {
    context = o;
    tracking = E;
  }
}
function staleValues(e, t = true) {
  try {
    return e();
  } finally {}
}
// node_modules/@solidjs/signals/dist/prod/core/identities.js
var names = new WeakMap;
var signalHook = null;

// node_modules/@solidjs/signals/dist/prod/core/context.js
function getContext(e, t = getOwner()) {
  let r;
  if (t)
    r = t.A[e.id];
  if (r === undefined)
    r = e.defaultValue;
  if (r === undefined) {
    throw new ContextNotFoundError;
  }
  return r;
}
function setContext(e, t, r = getOwner()) {
  if (!r) {
    throw new NoOwnerError;
  }
  r.A = {
    ...r.A,
    [e.id]: t === undefined ? e.defaultValue : t
  };
}
// node_modules/@solidjs/signals/dist/prod/core/effect.js
function effect(e, t, E, f) {
  const u = !!f?.user;
  const o = createEffectNode(e, t, E, u ? EFFECT_USER : EFFECT_RENDER, f);
  recompute(o, true);
  f?.defer ? applyStaged(o) : o.ue === NOT_PENDING && (o.T?.Re?.P || o.i === EFFECT_USER || f?.schedule ? globalQueue.enqueue(o.i, runEffect.bind(null, o), o.T?.Re) : runEffect(o, 0));
}
function notifyEffectStatus() {
  const e = this.m;
  const t = this.T?.U;
  if (e & STATUS_ERROR) {
    globalQueue.notify(this, STATUS_PENDING, 0);
    if (this.i === EFFECT_USER) {
      if (this.m & STATUS_ERROR)
        queueEffectRun(this);
      return;
    }
    escalate(this, unwrapStatusError(t));
  } else if (this.i === EFFECT_USER) {
    if (e & STATUS_PENDING && this.Ae && !t?.source?.T?.Ve)
      ext(this).fe = !(this.Ae = false);
  } else if (this.i === EFFECT_RENDER) {
    globalQueue.notify(this, STATUS_PENDING | STATUS_ERROR, e, t);
  }
}
function escalate(e, t, E) {
  if (!globalQueue.notify(e, STATUS_ERROR, STATUS_ERROR)) {
    haltReactivity(t);
    throw t;
  }
}
function runEffect(e, t) {
  if (!e.Ae || e.R & REACTIVE_DISPOSED)
    return;
  if (t && heldRunHook?.(e))
    return;
  if (t && attachHook?.(e))
    return;
  if (e.m & STATUS_ERROR && e.i === EFFECT_USER) {
    const t = unwrapStatusError(e.T?.U);
    e.ge = e.le;
    e.Ae = false;
    try {
      e.Je ? e.Je(t, () => {
        const t = e.ze;
        e.ze = undefined;
        t?.();
      }) : console.error(t);
    } catch (t) {
      escalate(e, t);
    }
    return;
  }
  const E = e.T?.U == null;
  const f = e.ze;
  e.ze = undefined;
  try {
    f?.();
    const t = e.qe(e.le, e.ge);
    if (false)
      ;
    e.ze = typeof t === "function" ? t : undefined;
  } catch (t) {
    ext(e).U = new StatusError(e, t);
    e.m |= STATUS_ERROR;
    escalate(e, t);
  } finally {
    e.ge = e.le;
    e.Ae = false;
    if (E)
      trimStaleDeps(e);
  }
}
GlobalQueue.q = runEffect;
function trackedEffect(e, t) {
  let E = false, f;
  const run = () => {
    if (!u.Ae || u.R & REACTIVE_DISPOSED)
      return;
    if (heldRunHook?.(u))
      return;
    const e = notifyEpoch;
    E = false;
    try {
      u.Ae = false;
      recompute(u);
    } finally {}
    for (let t = u.C;t !== null; t = t.G) {
      const o = t.S;
      if (o.ue !== NOT_PENDING && !(o.l & CONFIG_OVERRIDE) && (o.ue !== o.le || !Object.is(o.ue, o.le))) {
        if (o.l & CONFIG_HELD) {
          if (!E) {
            E = true;
            txOf(o).rn[EFFECT_USER - 1].push(f ||= () => {
              if (E) {
                u.Ae = true;
                run();
              }
            });
          }
        } else if (o.we <= e || o.X) {
          enqueueSub(u);
          schedule();
          break;
        }
      }
    }
  };
  const u = computed(() => {
    const t = u.ze;
    u.ze = undefined;
    t?.();
    const E = staleValues(e);
    u.ze = typeof E === "function" ? E : undefined;
  }, {
    ...t,
    lazy: true
  });
  u.ze = undefined;
  u.l = u.l & ~CONFIG_AUTO_DISPOSE | CONFIG_CHILDREN_FORBIDDEN;
  u.Ae = true;
  u.i = EFFECT_TRACKED;
  u.Z = run;
  enqueueSub(u);
  schedule();
}
setEffectStatusNotify(notifyEffectStatus);

// node_modules/@solidjs/signals/dist/prod/store/types.js
var $TRACK = Symbol(0);
var $TARGET = Symbol(0);
var $PROXY = Symbol(0);
var $RECORD = Symbol(0);
var rawValues = new WeakSet;
var rawValuesUsed = false;
var $THIN = Symbol(0);
var storeKeys = null;
function installStoreKeys(e) {
  storeKeys = e;
}
function isRawValue(e) {
  return rawValuesUsed && rawValues.has(e);
}
function markRaw(e) {
  if (typeof e === "function") {
    if (e.prototype)
      wrappableProtos.set(e.prototype, false);
  } else if (isWrappable(e)) {
    rawValuesUsed = true;
    rawValues.add(e);
  }
  return e;
}
function markRawOne(e) {
  if (isWrappable(e)) {
    if (e[$THIN] !== undefined)
      return;
    rawValuesUsed = true;
    rawValues.add(e);
  }
}
function markRawIngest(e) {
  if (Array.isArray(e)) {
    for (let r = 0, a = e.length;r < a; r++)
      markRawOne(e[r]);
  } else {
    for (const r in e)
      markRawOne(e[r]);
  }
}
var OBJECT_PROTO = Object.prototype;
var wrappableProtos = new WeakMap;
function isWrappable(e) {
  if (e == null || typeof e !== "object")
    return false;
  const r = Object.getPrototypeOf(e);
  if (r === OBJECT_PROTO || r === null)
    return true;
  if (Array.isArray(e))
    return true;
  let a = wrappableProtos.get(r);
  if (a === undefined) {
    a = Object.prototype.toString.call(e) === "[object Object]" && (typeof Node === "undefined" || !(e instanceof Node)) && isWrappable(r);
    wrappableProtos.set(r, a);
  }
  return a;
}
function ownEnumerableKeys(e) {
  return Reflect.ownKeys(e).filter((r) => Object.prototype.propertyIsEnumerable.call(e, r));
}
var writeOverride = false;
function setWriteOverride(e) {
  writeOverride = e;
}

// node_modules/@solidjs/signals/dist/prod/store/thinParents.js
var thinParents = new WeakMap;

// node_modules/@solidjs/signals/dist/prod/signals.js
function onCleanup(e) {
  return cleanup(e);
}
function accessor(e) {
  const t = read.bind(null, e);
  t[$REFRESH] = e;
  return t;
}
function createSignal(e, t) {
  if (typeof e === "function") {
    const r = computed(e, t);
    r.l &= ~CONFIG_AUTO_DISPOSE;
    return [accessor(r), setMemo.bind(null, r)];
  }
  const r = signal(e, t);
  if (signalHook !== null)
    signalHook(r);
  return [accessor(r), setSignal.bind(null, r)];
}
function createMemo(e, t) {
  return accessor(computed(e, t));
}
function createEffect(e, t, r) {
  effect(e, t.effect || t, t.error, {
    user: true,
    ...r
  });
}
function createRenderEffect(e, t, r) {
  effect(e, t, undefined, r);
}
function onSettled(e) {
  const t = getOwner();
  t && !(t.l & CONFIG_CHILDREN_FORBIDDEN) ? trackedEffect(() => untrack(e), undefined) : globalQueue.enqueue(EFFECT_USER, function fire() {
    if (dirtyQueue.Et >= dirtyQueue.Fe)
      return globalQueue.enqueue(EFFECT_USER, fire);
    e();
  });
}
// node_modules/@solidjs/signals/dist/prod/map.js
function mapArray(t, e, i) {
  const s = typeof i?.keyed === "function" ? i.keyed : undefined;
  const n = e.length > 1;
  const r = e;
  const o = {
    H: createOwner(),
    it: 0,
    st: t,
    ot: [],
    ft: r,
    ht: [],
    ln: [],
    Xe: s,
    ct: s || i?.keyed === false ? [] : undefined,
    lt: n && i?.keyed !== false ? [] : undefined,
    ut: i?.keyed === false,
    L: i?.fallback
  };
  const h = computed(updateKeyedMap.bind(o), undefined);
  h.l &= ~CONFIG_AUTO_DISPOSE;
  return accessor(h);
}
var pureOptions = {
  ownedWrite: true
};
function trySmallMove(t, e, i, s) {
  const n = t.ot;
  const r = t.it - 1;
  const o = [];
  const h = [];
  const f = [];
  let c = 256;
  let a = s;
  let u = s;
  while (a <= r && u <= i - 1) {
    const t = n[a];
    const s = e[u];
    if (t === s) {
      const t = a;
      do {
        u++;
      } while (++a <= r && u < i && n[a] === e[u]);
      f.push(t, u - a + t, a - t);
      continue;
    }
    let l = -1;
    let w = Math.min(32 - o.length, r - a, c);
    for (let t = 1;t <= w; t++) {
      if (n[a + t] === s) {
        l = t;
        break;
      }
    }
    c -= l === -1 ? w : l;
    let d = -1;
    w = Math.min(32 - h.length, i - 1 - u, c);
    for (let i = 1;i <= w; i++) {
      if (e[u + i] === t) {
        d = i;
        break;
      }
    }
    c -= d === -1 ? w : d;
    if (l !== -1 && (d === -1 || l <= d)) {
      while (l-- > 0)
        o.push(a++);
      continue;
    }
    if (d !== -1) {
      while (d-- > 0)
        h.push(u++);
      continue;
    }
    if (c <= 0 || o.length === 32 || h.length === 32)
      return false;
    o.push(a++);
    h.push(u++);
  }
  for (;a <= r; a++) {
    if (o.length === 32)
      return false;
    o.push(a);
  }
  for (;u <= i - 1; u++) {
    if (h.length === 32)
      return false;
    h.push(u);
  }
  return commitSmallMove(t, e, i, s, o, h, f);
}
function commitSmallMove(t, e, i, s, n, r, o) {
  const h = t.ot;
  let f;
  let c;
  let a;
  if (r.length !== 0) {
    a = new Array(n.length);
    for (c = 0;c < r.length; c++) {
      let t = -1;
      for (f = 0;f < n.length; f++) {
        if (!a[f] && h[n[f]] === e[r[c]]) {
          t = f;
          break;
        }
      }
      if (t === -1)
        return false;
      a[t] = true;
      r[c] = r[c] << 6 | t;
    }
  }
  for (f = 0;f < n.length; f++) {
    const t = h[n[f]];
    if (t === undefined)
      return false;
    for (c = s - 1;(c = h.indexOf(t, c + 1)) !== -1; )
      if (!n.includes(c))
        return false;
  }
  const u = t.ht;
  const l = t.ln;
  const w = u.slice(0, i);
  const d = l.slice(0, i);
  for (let t = 0;t < o.length; t += 3) {
    const e = o[t];
    const i = o[t + 1];
    if (e !== i) {
      for (let s = 0;s < o[t + 2]; s++) {
        w[i + s] = u[e + s];
        d[i + s] = l[e + s];
      }
    }
  }
  for (c = 0;c < r.length; c++) {
    const t = r[c] >> 6;
    const e = n[r[c] & 63];
    w[t] = u[e];
    d[t] = l[e];
  }
  t.ht = w;
  t.ln = d;
  t.it = i;
  t.ot = e;
  for (f = 0;f < n.length; f++) {
    if (a === undefined || !a[f])
      l[n[f]].dispose();
  }
  return true;
}
function stageRemoval(t, e, i, s, n, r, o, h, f) {
  const c = t.Xe;
  const a = t.ot;
  const u = t.ln;
  const l = [];
  let w = i;
  for (let d = i;d <= n; w++, d++) {
    const n = c ? c(e[d]) : e[d];
    while (w <= s && (c ? c(a[w]) : a[w]) !== n)
      l.push(u[w++]);
    if (w > s) {
      o.fill(undefined);
      return null;
    }
    r[d] = t.ht[w];
    o[d - i] = u[w];
    if (h)
      h[d - i] = t.ct[w];
    if (f)
      f[d - i] = t.lt[w];
  }
  for (;w <= s; w++)
    l.push(u[w]);
  return l;
}
function commitWindow(t, e, i, s, n, r, o, h, f) {
  const c = t.ln;
  const a = t.ct;
  const u = t.lt;
  const l = t.it;
  const w = i - l;
  let d, p;
  if (w > 0) {
    c.length = i;
    if (a)
      a.length = i;
    if (u)
      u.length = i;
    for (d = l - 1, p = i - 1;d > n; d--, p--) {
      c[p] = c[d];
      if (a)
        a[p] = a[d];
      if (u)
        u[p] = u[d];
    }
  } else if (w < 0) {
    for (d = n + 1, p = r + 1;d < l; d++, p++) {
      c[p] = c[d];
      if (a)
        a[p] = a[d];
      if (u)
        u[p] = u[d];
    }
    c.length = i;
    if (a)
      a.length = i;
    if (u)
      u.length = i;
  }
  for (p = s;p <= r; p++) {
    c[p] = o[p - s];
    if (a)
      writeRow(a[p] = h[p - s], e[p]);
    if (u)
      setSignal(u[p] = f[p - s], p);
  }
  for (p = r + 1;p < i; p++) {
    if (a)
      writeRow(a[p], e[p]);
    if (u && w !== 0)
      setSignal(u[p], p);
  }
}
var writeRow = (t, e) => t.le === e && t.ue === NOT_PENDING || setSignal(t, e);
function updateKeyedMap() {
  this.H.Ke = getOwner();
  let t = this.st() || [];
  t[$TRACK];
  const e = t.length;
  runWithOwner(this.H, updateKeyedRows.bind(this, t, e));
  return this.ht;
}
function updateKeyedRows(t, e) {
  const i = t.slice(0);
  let s, n, r, o, h, f = this.ct ? this.ut ? () => {
    o[r] = signal(i[n], pureOptions);
    return this.ft(accessor(o[r]), n);
  } : () => {
    o[r] = signal(i[n], pureOptions);
    h && (h[r] = signal(n, pureOptions));
    return this.ft(accessor(o[r]), h ? accessor(h[r]) : undefined);
  } : this.lt ? () => {
    const t = i[n];
    h[r] = signal(n, pureOptions);
    return this.ft(t, accessor(h[r]));
  } : () => {
    const t = i[n];
    return this.ft(t);
  };
  if (e === 0) {
    if (this.it !== 0) {
      this.H.dispose(false);
      this.ln = [];
      this.ot = [];
      this.ht = [];
      this.it = 0;
      this.ct && (this.ct = []);
      this.lt && (this.lt = []);
    }
    if (this.L && !this.ht.length) {
      this.ln[0]?.dispose();
      this.ht[0] = runWithOwner(this.ln[0] = createOwner(), this.L);
    }
  } else if (this.it === 0) {
    const t = new Array(e);
    const c = new Array(e);
    o = this.ct && new Array(e);
    h = this.lt && new Array(e);
    try {
      for (n = 0;n < e; n++) {
        r = n;
        t[n] = runWithOwner(c[n] = createOwner(), f);
      }
    } catch (t) {
      for (s = 0;s <= n; s++)
        c[s]?.dispose();
      throw t;
    }
    if (this.ln[0])
      this.ln[0].dispose();
    this.ht = t;
    this.ln = c;
    o && (this.ct = o);
    h && (this.lt = h);
    this.ot = i;
    this.it = e;
  } else {
    let t, c, a, u, l, w, d, p, m, O;
    for (t = 0, c = Math.min(this.it, e);t < c && (this.ot[t] === i[t] || this.ct && compare(this.Xe, this.ot[t], i[t])); t++) {
      if (this.ct)
        writeRow(this.ct[t], i[t]);
    }
    for (c = this.it - 1, a = e - 1;c >= t && a >= t && (this.ot[c] === i[a] || this.ct && compare(this.Xe, this.ot[c], i[a])); c--, a--)
      ;
    if (t === e && this.it === e) {
      this.ot = i;
      return;
    }
    if (e <= this.it && c - t > 64 && this.ct === undefined && this.lt === undefined) {
      const s = t + (a - t >> 1);
      const n = i[s];
      const r = Math.min(c, s + 32);
      let o = Math.max(t, s - 32);
      while (o <= r && this.ot[o] !== n)
        o++;
      if (o <= r && trySmallMove(this, i, e, t))
        return;
    }
    const _ = e - this.it;
    const y = a - t + 1;
    const A = new Array(e);
    const g = new Array(y);
    o = this.ct ? new Array(y) : undefined;
    h = this.lt ? new Array(y) : undefined;
    const R = _ < 0 ? stageRemoval(this, i, t, c, a, A, g, o, h) : null;
    if (R !== null) {
      if (R.length !== 0)
        p = R;
    } else {
      w = new Map;
      d = new Array(y);
      for (n = a;n >= t; n--) {
        u = i[n];
        l = this.Xe ? this.Xe(u) : u;
        s = w.get(l);
        d[n - t] = s === undefined ? -1 : s;
        w.set(l, n);
      }
      for (s = t;s <= c; s++) {
        u = this.ot[s];
        l = this.Xe ? this.Xe(u) : u;
        n = w.get(l);
        if (n !== undefined && n !== -1) {
          A[n] = this.ht[s];
          g[n - t] = this.ln[s];
          o && (o[n - t] = this.ct[s]);
          h && (h[n - t] = this.lt[s]);
          n = d[n - t];
          w.set(l, n);
        } else {
          (p ??= []).push(this.ln[s]);
        }
      }
      try {
        for (n = t;n <= a; n++) {
          if (g[n - t] !== undefined)
            continue;
          (m ??= []).push(g[n - t] = createOwner());
          if (false)
            ;
          r = n - t;
          A[n] = runWithOwner(g[n - t], f);
        }
      } catch (t) {
        if (m)
          for (s = 0;s < m.length; s++)
            m[s].dispose();
        throw t;
      }
    }
    for (s = 0;s < t; s++)
      A[s] = this.ht[s];
    for (n = a + 1;n < e; n++)
      A[n] = this.ht[n - _];
    commitWindow(this, i, e, t, c, a, g, o, h);
    this.ht = A;
    this.it = e;
    this.ot = i;
    if (p)
      for (s = 0;s < p.length; s++)
        p[s].dispose();
  }
}
function compare(t, e, i) {
  return t ? t(e) === t(i) : true;
}
// node_modules/@solidjs/signals/dist/prod/store/hooks.js
var affectsHooks = null;

// node_modules/@solidjs/signals/dist/prod/store/thin.js
var $S = Symbol();
var $DEEP = Symbol();
setSlotUnobserved(release);
var staged = null;
installStoreHooks(() => {}, () => {
  const e = staged;
  staged = null;
  if (e !== null)
    for (const n of e)
      release(n);
});
function release(e, n) {
  if (e.o !== null)
    return;
  if (e.ue !== NOT_PENDING || e.l & (CONFIG_OVERRIDE | CONFIG_HELD | CONFIG_GUESS))
    return void (staged ??= new Set).add(e);
  if (e.T !== null && !n)
    return void (laneCarried ??= new Set).add(e);
  const t = e.O;
  const i = e.Xe;
  if (i === $TRACK) {
    if (t.k !== e || t.l && e.le !== t.v)
      return;
    t.k = null;
  } else if (i === $DEEP) {
    if (t.dv !== e)
      return;
    t.dv = null;
  } else if (t.n?.[i] === e) {
    if (!Object.is(e.le, seed(t, i)))
      return;
    delete t.n[i];
    t.q--;
  } else if (t.h?.[i] === e) {
    if (t.c !== null || e.le !== (valueOf(t, i) !== ABSENT))
      return;
    delete t.h[i];
    t.q--;
  } else
    return;
  if (t.q === 0) {
    t.n = t.h = null;
    if (t.rr !== null && t.k === null)
      t.rr.live.delete(t);
  }
}
var laneCarried = null;
var ABSENT = Symbol(0);
var DELEGATE = {};
var targets = new WeakMap;
var hasOwn = Object.prototype.hasOwnProperty;
var lookupGetter = Object.prototype.__lookupGetter__;
var propertyIsEnumerable = Object.prototype.propertyIsEnumerable;
var writing = 0;
var guess = null;
var guessed = null;
var under = null;
var echo = null;
var userWrite = false;
var directCommit = false;
var isThin = (e) => e !== null && typeof e === "object" && e[$THIN] !== undefined;
function thinWrap(e, n = null, t = null) {
  const i = n?.map ?? targets;
  let r = i.get(e);
  if (r === undefined) {
    if (isThin(e)) {
      const i = e[$THIN].rr;
      if (n === null || i === n || t === null)
        return e;
      return n.map.get(chainSlot(t, e, false)).p;
    }
    const l = Array.isArray(e);
    r = {
      v: e,
      n: null,
      h: null,
      k: null,
      p: null,
      r: l,
      rr: n,
      dk: null,
      gone: false,
      pl: undefined,
      mk: null,
      dv: null,
      s: false,
      c: null,
      cv: null,
      hd: null,
      w: false,
      ws: 0,
      rt: null,
      x: false,
      q: 0,
      o: null,
      l: l && !!n?.opt,
      da: null,
      ks: null,
      over: false,
      lg: null,
      u: t,
      d: false,
      sv: null
    };
    const o = l ? [] : {};
    o[$S] = r;
    r.rt = t === null ? r : t.rt;
    r.p = new Proxy(o, BASE);
    i.set(e, r);
  }
  return r.p;
}
var wrap = thinWrap;
var held = (e, n) => !isThin(n) ? n : e.rr === null ? n[$THIN].rr === null ? n[$THIN].v : n : n[$THIN].rr === e.rr ? n[$THIN].v : chainSlot(e, n);
function reach(e, n) {
  if (writing !== 0 && e.rr === null && e.ws === session) {
    const e = n[$THIN];
    if (e)
      e.ws = session;
  }
  return n;
}
function child(e, n) {
  if (e.s) {
    const t = e.rr === null || !isWrappable(n) ? undefined : e.rr.map.get(isThin(n) && n[$THIN].rr !== e.rr ? chainSlot(e, n, false) : n);
    return t !== undefined && t.c !== null ? t.p : n;
  }
  if (!isWrappable(n) || isRawValue(n))
    return n;
  const t = wrap(n, e.rr, e);
  reach(e, t);
  return t;
}
var scopes = [];
var session = 0;
var sessions = 0;
var scopeOf = (e) => e.rr ?? e.rt;
function inDraft(e) {
  if (writing !== 0) {
    const n = scopeOf(e);
    if (scopes[0] === n || scopes.includes(n) || e.rr === null && e.ws === session)
      return true;
    if (userWrite && e.rr?.ow && !scopes[scopes.length - 1].opt)
      return true;
  }
  return writeOverride && e.rr !== null;
}
var unwrapThin = (e) => isThin(e) ? e[$THIN].v : e;
var writerView = false;
var placed = new WeakMap;
var draftRead = null;
function peek(e, n, t = 0) {
  if (writerView && guessed !== null && n.rr?.opt)
    return guessed(e);
  if (guessed !== null && n.rr?.opt && inDraft(n)) {
    if (userWrite) {
      const i = guessed(e);
      if (t && context === null) {
        const r = t === 1 ? placed.get(n.v) : undefined;
        if (r !== undefined) {
          const n = isWrappable(r[1]) ? r[1][e.Xe] : undefined;
          if (isWrappable(i))
            i !== n && placed.set(i, [r[0], n]);
          else if (!Object.is(i, n))
            read(r[0]);
        }
        if (e.l & CONFIG_GUESS && (t === 1 || i === ABSENT !== (under(e) === ABSENT)))
          read(e);
      }
      return i;
    }
    if (e.l & CONFIG_GUESS)
      return under(e);
  }
  if (inDraft(n)) {
    if (e.ue === NOT_PENDING)
      return e.le;
    if (t === 1 && userWrite && (e.l & (CONFIG_HELD | CONFIG_OVERRIDE)) === CONFIG_HELD)
      draftRead = txOf(e);
    return e.ue;
  }
  return tracking ? untrack(() => read(e)) : read(e);
}
function seed(e, n) {
  return e.c !== null ? DELEGATE : hasOwn.call(e.v, n) ? e.v[n] : ABSENT;
}
var chainEq = (e, n) => (t, i) => {
  const through = (t) => t === DELEGATE ? untrack(() => innerValue(e, n)) : t;
  return Object.is(through(t), through(i));
};
var innerValue = (e, n) => inner(e, () => valueOf(e.c[$THIN], n));
function nodeOf(e, n, t = seed(e, n)) {
  const i = e.n ??= Object.create(null);
  let r = i[n];
  if (r === undefined) {
    r = i[n] = slot(e, t, e.c !== null ? chainEq(e, n) : Object.is, n);
    e.q = (e.q || 0) + 1;
    if (!hasOwn.call(e.v, n))
      e.x = true;
    if (e.rr !== null)
      e.rr.live.add(e);
  }
  return r;
}
function holdsKeys(e) {
  const n = e.k;
  const t = getObserver();
  if (n === null || t === null || inDraft(e))
    return false;
  const i = n.Ze;
  return i !== null && i.u === t && (!(t.R & REACTIVE_RECOMPUTING_DEPS) || i.Ne === t.de);
}
var obsParent = thinParents;
function rootOf(e) {
  for (let n;(n = obsParent.get(e)) !== undefined; )
    e = n[0];
  return e;
}
function noteParent(e, n, t) {
  const i = e?.[$THIN];
  if (i !== undefined && i !== n && !obsParent.has(i) && rootOf(n) !== i)
    obsParent.set(i, [n, t]);
}
function slot(e, n, t, i) {
  for (let n = e;n !== null && !n.d; n = n.u)
    n.d = true;
  const r = slotSignal(n, t, e, i, false);
  if (e.rr !== null)
    r.l |= CONFIG_NO_SNAPSHOT;
  if (affectsHooks !== null)
    affectsHooks.ro(e, r, i);
  return r;
}
GlobalQueue.so = {
  node: (e, n) => e.l && L.ix(n) !== -2 ? keyNode(e) : nodeOf(e, n),
  target: (e, n) => isThin(e) ? e[$THIN] : isWrappable(e) ? (n?.map ?? targets).get(e) : undefined,
  keys: keysOf,
  value: valueOf,
  sub: (e) => subChains.get(e)?.values() ?? [],
  view: (e) => void (writerView = e)
};
function valueOf(e, n, t = 0) {
  if (e.l) {
    const i = L.ix(n);
    if (i !== -2)
      return L.value(e, i, t);
  }
  const i = e.n?.[n];
  const r = i !== undefined ? peek(i, e, t) : seed(e, n);
  return r === DELEGATE ? innerValue(e, n) : r;
}
function keysOf(e) {
  const n = e.n;
  if (e.r) {
    if (!e.w && !e.x && e.c === null && e.k === null)
      return ownOf(e.v);
    const t = valueOf(e, "length");
    const i = [];
    for (let n = 0;n < t; n++)
      if (valueOf(e, n) !== ABSENT)
        i.push("" + n);
    i.push("length");
    const meta = (e) => e !== "length" && (typeof e === "symbol" || "" + (+e >>> 0) !== e);
    for (const n of e.mk ??= Reflect.ownKeys(e.v).filter(meta))
      if (valueOf(e, n) !== ABSENT)
        i.push(n);
    if (n !== null) {
      for (const t of Reflect.ownKeys(n))
        if (meta(t) && !hasOwn.call(e.v, t) && peek(n[t], e, 2) !== ABSENT)
          i.push(t);
    }
    return i;
  }
  if (e.c !== null) {
    const t = keysOf(e.c[$THIN]).filter((n) => valueOf(e, n) !== ABSENT);
    if (n !== null) {
      for (const i of Reflect.ownKeys(n))
        if (!t.includes(i) && valueOf(e, i) !== ABSENT)
          t.push(i);
    }
    return t;
  }
  const t = ownOf(e.v);
  if (n === null || !(e.gone || e.x))
    return t;
  const i = e.gone ? t.filter((t) => n[t] === undefined || peek(n[t], e, 2) !== ABSENT) : t;
  if (e.x) {
    for (const t of Reflect.ownKeys(n))
      if (!hasOwn.call(e.v, t) && peek(n[t], e, 2) !== ABSENT)
        i.push(t);
  }
  return i;
}
var CHAINED = [];
var L = null;
function keyNode(e) {
  if (e.k === null) {
    e.k = e.l ? slot(e, e.c !== null ? CHAINED : e.v, L.eq(e), $TRACK) : slot(e, 0, isEqual, $TRACK);
    if (e.rr !== null)
      e.rr.live.add(e);
  }
  return e.k;
}
function track(e) {
  if (!inDraft(e) && getObserver() !== null) {
    read(keyNode(e));
    if (e.ks)
      for (const [n, t] of e.ks)
        t.l & (CONFIG_GUESS | CONFIG_OVERRIDE) || n === question ? read(t) : e.ks.delete(n);
  }
}
function put(e, n, t) {
  for (let n = e;n !== null && n.sv !== null; n = n.u)
    n.sv = null;
  if (directCommit) {
    n.le = typeof t === "function" ? t(n.le) : t;
    return;
  }
  if (guess !== null && userWrite && e.rr?.opt) {
    guess(n, t);
    (e.rr.g ??= new Set).add(n);
  } else {
    if (userWrite && e.rr?.node && (n.l & (CONFIG_HELD | CONFIG_MANUAL_WRITE)) === CONFIG_HELD && txOf(n) !== flushTransaction)
      heldHit = e.rr.node;
    setSignal(n, t);
    if (e.dv !== null && n !== e.dv)
      setSignal(e.dv, (e) => e + 1);
    if (e.rr !== null)
      userWrite ? n.l |= CONFIG_MANUAL_WRITE : (n.l &= ~CONFIG_MANUAL_WRITE, holdWithDerive(e, n));
    if (holdIn !== null && n.ue !== NOT_PENDING && !(n.l & (CONFIG_HELD | CONFIG_OVERRIDE)))
      holdNode(n, holdIn);
    if (!userWrite && !e.rr?.opt && flushTransaction === null && n.l & CONFIG_HELD)
      joinFuture(txOf(n));
  }
}
var holdIn = null;
var bumpFor = null;
var bumped = false;
function write(e, n, t, i = write) {
  if (userWrite && e.c !== null && e.rr !== null && !e.rr.opt)
    e.r ? privatize(e) : overlays(e.rr).has(e) || overlays(e.rr).set(e, null);
  if (e.l) {
    const i = L.ix(n);
    if (i !== -2)
      return L.write(e, i, t);
  }
  const r = e.n?.[n];
  if ((!e.w || r === undefined) && Object.is(seed(e, n), t))
    return;
  if (t === ABSENT)
    e.gone = true;
  const l = r ?? nodeOf(e, n);
  let o = i !== write ? i : peek(l, e);
  if (o === DELEGATE)
    o = innerValue(e, n);
  if (echo !== null && userWrite && e.rr?.opt && isWrappable(t)) {
    const e = l.l & CONFIG_GUESS ? under(l) : l.le;
    if (e !== t && echo(e, t))
      t = e;
  }
  if (Object.is(o, t) && (userWrite || !(l.l & CONFIG_GUESS))) {
    if (userWrite && guessed !== null && l.l & CONFIG_GUESS && context === null)
      read(l);
    return;
  }
  put(e, l, typeof t === "function" ? () => t : t);
  e.w = true;
  const u = e.h?.[n];
  if (u !== undefined)
    put(e, u, t !== ABSENT);
  if (e.k !== null && !e.l && (e.r ? n !== "length" : o === ABSENT || t === ABSENT)) {
    if (bumpFor === e)
      return void (bumped = true);
    let n = e.k;
    if (userWrite && guess !== null && !e.r && e.rr?.opt && n.l & CONFIG_GUESS && n.T.ce !== question) {
      const t = e.ks ??= new Map;
      let i = t.get(question);
      if (i === undefined) {
        t.set(question, i = slot(e, 0, isEqual, $TRACK));
        forEachDependent(n, (e) => link(i, e));
      }
      n = i;
    }
    put(e, n, (e) => e + 1);
  }
}
function linkedTo(e, n) {
  for (let t = n.o;t !== null; t = t.t)
    if (t.u === e)
      return true;
  return false;
}
function feeds(e, n) {
  for (let t = e.C;t; t = t.G) {
    const e = t.S;
    if (e === n || e.he > n.he && feeds(e, n))
      return true;
  }
  return false;
}
var stands = () => false;
var serving = null;
var standing = null;
function pullFamily(e) {
  const n = e.rr.node;
  if (n === null || inDraft(e))
    return;
  const t = context;
  if (t?.o && feeds(n, t))
    return;
  if (n.m & (STATUS_PENDING | STATUS_ERROR) || n.l & CONFIG_STAGED_ERROR) {
    if (verdict === null && n.m & STATUS_PENDING) {
      const n = stands(e);
      if (n)
        return void (n === 2 ? serving = context : n === 3 && (standing = context));
    }
    if (t !== null && t.i === EFFECT_RENDER && n.m & STATUS_PENDING && n.l & CONFIG_HELD && flushTransaction !== txOf(n) && !linkedTo(t, n))
      return;
    if (t?.C !== undefined && n.l & CONFIG_STAGED_ERROR)
      link(n, t);
    if (observeFlightHook && n.l & CONFIG_VERDICT && !(n.R & EFFECT_RENDER << 21) && tracking) {
      for (let e = n.C;e; e = e.G)
        if (e.S.m & STATUS_PENDING)
          read(e.S);
    }
    read(n);
  } else {
    let t = context;
    if (t?.Qe)
      t = t.Ke;
    if (t)
      pullComputed(n, t);
    untrack(() => read(n));
    if (observeFlightHook && n.l & CONFIG_VERDICT && !(n.R & EFFECT_RENDER << 21) && tracking) {
      const t = e.rr;
      t.w = 0;
      for (let e = n.C;e; e = e.G)
        if (e.S.m & STATUS_PENDING)
          t.w = 1, read(e.S);
    }
  }
}
function holdWithDerive(e, n) {
  const t = e.rr.node;
  if (laneStageHook && passLane !== null && n.ue !== NOT_PENDING && !(n.l & CONFIG_OVERRIDE)) {
    list(n, passLane);
    n.l |= CONFIG_OVERRIDE;
    return;
  }
  if (t !== null && t.l & CONFIG_HELD && n.ue !== NOT_PENDING && !(n.l & (CONFIG_HELD | CONFIG_OVERRIDE))) {
    holdNode(n, txOf(t));
    n.T.Ve = t.T.Ve;
  }
}
function pairLate(e, n) {
  const t = n.le;
  const i = n.ue;
  const r = e.rr;
  const l = e.r ? r.key : null;
  if (e.s || l === undefined || !isWrappable(t) || !isWrappable(i) || Array.isArray(t) !== Array.isArray(i) || protoOf(t) !== protoOf(i) || l !== null && l(t) !== l(i) || r.map.has(t) || r.map.has(i))
    return;
  for (const n of Reflect.ownKeys({
    ...e.v,
    ...e.n
  })) {
    const r = e.n[n];
    const l = r ? r.le : e.v[n];
    if (l === i || (r && r.ue !== NOT_PENDING ? r.ue : l) === t)
      return;
  }
  if (!stageRow(r, t, i, n))
    return;
  n.ue = NOT_PENDING;
  n.l &= ~CONFIG_HELD;
}
function stageRow(e, n, t, i) {
  const r = wrap(n, e)[$THIN];
  if (r.rr !== e)
    return false;
  const l = i.T;
  for (const e of Reflect.ownKeys({
    ...n,
    ...t
  })) {
    const i = hasOwn.call(t, e) ? t[e] : ABSENT;
    if (!Object.is(hasOwn.call(n, e) ? n[e] : ABSENT, i)) {
      const n = nodeOf(r, e);
      n.ue = i;
      holdNode(n, l.Re);
      n.T.Ve = l.Ve;
    }
  }
  r.w = r.gone = true;
  return true;
}
function thinRunDirect(e) {
  const n = directCommit;
  directCommit = true;
  try {
    e();
  } finally {
    directCommit = n;
  }
}
function writeSlot(e, n, t) {
  if (e.r) {
    const i = valueOf(e, "length");
    if (n === "length") {
      for (let n = t;n < i; n++)
        write(e, n, ABSENT);
    } else if (typeof n === "string" && "" + (+n >>> 0) === n) {
      if (+n >= i)
        write(e, "length", +n + 1);
    }
  }
  write(e, n, t);
}
function famGuessing(e) {
  if (e.g) {
    for (const n of e.g)
      if (carries(n))
        return true;
  }
  return false;
}

class Box {
  d;
  constructor(e) {
    this.d = e;
  }
}
var carries = (e) => e != null && (e.l & CONFIG_OVERRIDE) !== 0;
function hasGuess(e) {
  if (carries(e.k))
    return true;
  if (e.n !== null) {
    for (const n of Reflect.ownKeys(e.n))
      if (carries(e.n[n]))
        return true;
  }
  return false;
}
var polluting = (e, n) => n === "__proto__" || n === "prototype" || n === "constructor" && inDraft(e);
var protoOf = Object.getPrototypeOf;
var arraySlice = Array.prototype.slice;
function thinSlice(e, n) {
  if (e || n !== undefined)
    return arraySlice.call(this, e, n);
  const t = this[$THIN], i = this.length, r = new Array(i), l = tracking && context !== null, o = t.rr === null && t.c === null && (!l || standing === null) && (getObserver() !== null || (verdict === null || affectsHooks === null) && true) && !inDraft(t);
  for (let e = 0, n, u;e < i; e++) {
    if (o && (u = t.n?.[e]) !== undefined) {
      n = l ? read(u) : peek(u, t, 1);
      if (n === null || typeof n !== "object") {
        if (n !== ABSENT) {
          r[e] = n;
          continue;
        }
      } else if (u.pxv === n) {
        r[e] = u.px;
        continue;
      } else if (!(n instanceof Box)) {
        const i = child(t, n);
        if (signalHook !== null)
          noteParent(i, t, e);
        r[e] = u.px = i;
        u.pxv = n;
        continue;
      }
    }
    if ((n = this[e]) !== undefined || e in this)
      r[e] = n;
  }
  return r;
}
function frameRead2(e, n, t) {
  let i;
  if (standing !== null && standing === context && t && (n.l & (CONFIG_HELD | CONFIG_OVERRIDE)) === CONFIG_HELD)
    link(n, context), staleReader(context, txOf(n)), i = n.le;
  else
    i = t ? read(n) : peek(n, e, 1);
  if (serving !== null && serving === context && n.l & CONFIG_GUESS)
    i = guessed(n);
  return i;
}
var ownOf = (e) => {
  const n = Object.getOwnPropertyNames(e), t = Object.getOwnPropertySymbols(e);
  return t.length ? n.concat(t) : n;
};
var NONE = Object.create(null);
var protoNode = (e) => e.o ??= slot(e, protoOf(e.v), Object.is, "[[Prototype]]");
var protoNow = (e) => e.o ? peek(e.o, e) : protoOf(e.v);
function ownKeysOf(e) {
  if (e.c !== null)
    return CHAIN.ownKeys({
      [$S]: e
    });
  if (verdict !== null && affectsHooks !== null && getObserver() === null)
    affectsHooks.io(e, undefined);
  if (e.rr !== null)
    pullFamily(e);
  track(e);
  return keysOf(e);
}
installStoreKeys(ownKeysOf);
var BASE = {
  get(e, n, t) {
    const i = e[$S];
    if (verdict !== null && affectsHooks !== null && getObserver() === null)
      affectsHooks.io(i, typeof n === "symbol" ? undefined : n);
    if (i.c !== null)
      return CHAIN.get(e, n, t);
    const r = typeof n === "symbol";
    if (r) {
      if (n === $THIN)
        return i;
      if (n === $PROXY)
        return t;
      if (n === $TARGET || n === $RECORD)
        return;
      if (n === $REFRESH)
        return i.rr?.node ?? undefined;
    }
    if (i.rr !== null)
      pullFamily(i);
    if (r && n === $TRACK)
      return track(i), undefined;
    const l = tracking && context !== null && !inDraft(i);
    let o = i.n?.[n];
    if (i.l && !r) {
      const e = L.ix(n);
      if (e !== -2)
        return L.get(i, e, l);
    }
    if (o === undefined) {
      const e = hasOwn.call(i.v, n);
      if (!e && polluting(i, n))
        return;
      let r = i.v;
      if (!e && !i.r && (i.o || protoOf(i.v) !== Object.prototype))
        r = (l ? read(protoNode(i)) : protoNow(i)) ?? NONE;
      if (e ? !l && lookupGetter.call(i.v, n) !== undefined : (n in r)) {
        const e = Reflect.get(r, n, t);
        return typeof e === "function" ? e === arraySlice ? thinSlice : e : child(i, e);
      }
      if (!l) {
        if (!e)
          return;
        const t = child(i, i.v[n]);
        if (signalHook !== null)
          noteParent(t, i, n);
        return t;
      }
      o = nodeOf(i, n, e && lookupGetter.call(i.v, n) !== undefined ? new Box(Object.getOwnPropertyDescriptor(i.v, n)) : seed(i, n));
    }
    if ((o.l & (CONFIG_HELD | CONFIG_GUESS)) === CONFIG_HELD && i.rr !== null)
      pairLate(i, o);
    const u = frameRead2(i, o, l);
    if (u === null || typeof u !== "object")
      return u !== ABSENT ? u : polluting(i, n) ? undefined : Reflect.get(protoOf(i.v) ?? {}, n, t);
    if (o.pxv === u)
      return reach(i, o.px);
    if (u instanceof Box)
      return u.d.get ? u.d.get.call(t) : child(i, u.d.value);
    const f = child(i, u);
    if (signalHook !== null)
      noteParent(f, i, n);
    o.px = f;
    o.pxv = u;
    return f;
  },
  has(e, n) {
    const t = e[$S];
    if (t.c !== null)
      return CHAIN.has(e, n);
    if (verdict !== null && affectsHooks !== null && getObserver() === null)
      affectsHooks.io(t, n);
    if (n === $THIN || n === $PROXY || n === $TRACK)
      return true;
    if (t.rr !== null)
      pullFamily(t);
    if (t.l) {
      const e = L.ix(n);
      if (e !== -2)
        return L.has(t, e, !inDraft(t) && getObserver() !== null);
    }
    if (!inDraft(t) && getObserver() !== null) {
      const e = t.h ??= Object.create(null);
      if (e[n] === undefined) {
        const i = t.n?.[n];
        const r = i !== undefined && !(i.l & CONFIG_OVERRIDE) && i.ue !== NOT_PENDING;
        const l = r ? i.le !== ABSENT : i !== undefined ? peek(i, t, 2) !== ABSENT : hasOwn.call(t.v, n);
        const o = e[n] = slot(t, l, isEqual, n);
        if (r && i.ue !== ABSENT !== l) {
          o.ue = !l;
          const e = i.T?.Re;
          if (e)
            list(o, e), o.l |= i.l & CONFIG_HELD;
          else
            queuePendingNode(o);
        }
        t.q = (t.q || 0) + 1;
        if (t.rr !== null)
          t.rr.live.add(t);
      }
      return read(e[n]);
    }
    if (t.n?.[n] === undefined)
      return n in t.v;
    const i = valueOf(t, n, 2);
    return i !== ABSENT || !hasOwn.call(t.v, n) && n in t.v;
  },
  ownKeys: (e) => ownKeysOf(e[$S]),
  getOwnPropertyDescriptor(e, n) {
    const t = e[$S];
    if (t.c !== null)
      return CHAIN.getOwnPropertyDescriptor(e, n);
    if (verdict !== null && affectsHooks !== null && getObserver() === null)
      affectsHooks.io(t, n);
    if (t.r && n === "length")
      return {
        value: valueOf(t, n),
        writable: true,
        enumerable: false,
        configurable: !Array.isArray(e)
      };
    const i = holdsKeys(t) || BASE.has(e, n) ? valueOf(t, n) : ABSENT;
    if (i === ABSENT)
      return;
    if (i instanceof Box)
      return i.d.get || i.d.set ? {
        ...i.d,
        configurable: true
      } : {
        ...i.d,
        value: child(t, i.d.value),
        configurable: true
      };
    const r = Object.getOwnPropertyDescriptor(t.v, n);
    if (r && (r.get || r.set))
      return r.configurable = true, r;
    return {
      value: child(t, i),
      writable: true,
      enumerable: r ? r.enumerable : true,
      configurable: true
    };
  },
  defineProperty(e, n, t) {
    const i = e[$S];
    if (!inDraft(i))
      return true;
    if (n === "__proto__")
      return true;
    if (!t.get && !t.set && t.enumerable !== false && t.writable !== false)
      writeSlot(i, n, held(i, t.value));
    else
      write(i, n, new Box(t.get || t.set ? t : {
        ...t,
        value: unwrapThin(t.value)
      }));
    return true;
  },
  set(e, n, t) {
    const i = e[$S];
    if (!inDraft(i))
      return true;
    if (n === "__proto__")
      return true;
    if (i.c !== null && i.c[$THIN].rr?.node?.m & STATUS_UNINITIALIZED)
      return true;
    if (i.s)
      return rawThin(t), writeSlot(i, n, t), true;
    const r = i.c !== null && isThin(t) && unwrapThin(t) === valueOf(i.c[$THIN], n) ? t[$THIN].v : held(i, t);
    if (i.rr?.opt && !userWrite && guessed !== null && isWrappable(r)) {
      const e = valueOf(i, n);
      let t = isWrappable(e) ? i.rr.map.get(e) : undefined;
      const l = i.rr.key;
      const o = l ? l(r) : undefined;
      if (t === undefined || t.r !== Array.isArray(r) || !famGuessing(i.rr) || i.l && o !== undefined && keyAt(l, t) !== o) {
        t = undefined;
        if (o !== undefined) {
          for (const e of i.rr.live)
            if (e !== i && e.r === Array.isArray(r) && hasGuess(e) && l(e.p) === o) {
              t = e;
              break;
            }
        }
      }
      if (t !== undefined) {
        thinReconcile(t.p, r, i.rr.key ?? null, 0);
        if (e !== t.v)
          writeSlot(i, n, t.v);
        return true;
      }
      if (o !== undefined && i.l && carries(i.k))
        for (const e of L.screen(i)) {
          const t = isWrappable(e) ? i.rr.map.get(e)?.c : null;
          if (t && l(t) === o)
            return thinReconcile(t, r, l, 0), writeSlot(i, n, chainSlot(i, t)), true;
        }
    }
    writeSlot(i, n, r);
    return true;
  },
  deleteProperty(e, n) {
    const t = e[$S];
    if (inDraft(t))
      write(t, n, ABSENT);
    return true;
  },
  getPrototypeOf: (e) => protoNow(e[$S]),
  setPrototypeOf: () => false
};
var inner = (e, n) => {
  if (!inDraft(e))
    return n();
  const t = writerView;
  writerView ||= userWrite;
  try {
    return untrack(n);
  } finally {
    writerView = t;
  }
};
function chainTracked(e) {
  if (inDraft(e) || getObserver() === null)
    return false;
  read(e.cv ??= slot(e, 0, isEqual, $PROXY));
  return true;
}
function chainHas(e, n) {
  if (n === $THIN || n === $PROXY || n === $TRACK)
    return true;
  if (e.rr !== null)
    pullFamily(e);
  const t = chainTracked(e);
  if (e.l) {
    const i = L.ix(n);
    if (i !== -2)
      return L.has(e, i, t);
  }
  let i = e.n?.[n];
  if (i === undefined && t)
    i = nodeOf(e, n);
  const r = i === undefined ? DELEGATE : t ? read(i) : peek(i, e);
  return r === DELEGATE ? inner(e, () => (n in e.c)) : r !== ABSENT;
}
function chainGet(e, n, t) {
  if (n === $THIN)
    return e;
  if (n === $PROXY)
    return t;
  if (n === $REFRESH)
    return e.rr?.node ?? undefined;
  if (e.rr !== null)
    pullFamily(e);
  const i = chainTracked(e);
  if (n === $TRACK)
    return track(e), inner(e, () => e.c[$TRACK]);
  if (e.l) {
    const t = L.ix(n);
    if (t !== -2)
      return L.get(e, t, i);
  }
  let r = e.n?.[n];
  const l = e.c[$THIN];
  if (r === undefined && !hasOwn.call(l.v, n) && l.n?.[n] === undefined && n in l.v)
    return e.c[n];
  if (r === undefined && i)
    r = nodeOf(e, n);
  const o = r === undefined ? DELEGATE : i ? read(r) : peek(r, e);
  if (i && o !== DELEGATE && r.l & CONFIG_GUESS)
    inner(e, () => e.c[n]);
  if (o === DELEGATE) {
    const t = inner(e, () => e.c[n]);
    return e.rr !== null && isThin(t) && t[$THIN].rr !== e.rr ? subChain(e, n, t) : t;
  }
  return o === ABSENT ? undefined : child(e, o);
}
var CHAIN = {
  get: (e, n, t) => chainGet(e[$S], n, t),
  has: (e, n) => chainHas(e[$S], n),
  ownKeys(e) {
    const n = e[$S];
    if (n.rr !== null)
      pullFamily(n);
    if (chainTracked(n))
      track(n), Reflect.ownKeys(n.c);
    return keysOf(n);
  },
  getOwnPropertyDescriptor(e, n) {
    const t = e[$S];
    if (t.r && n === "length")
      return {
        value: valueOf(t, n),
        writable: true,
        enumerable: false,
        configurable: false
      };
    if (!chainHas(t, n))
      return;
    return {
      value: chainGet(t, n, t.p),
      writable: true,
      enumerable: true,
      configurable: true
    };
  }
};
var subChains = new WeakMap;
var rowChains = new WeakMap;
var chainRaws = new WeakSet;
function subChain(e, n, t) {
  let i = subChains.get(e);
  if (i === undefined)
    subChains.set(e, i = new Map);
  const r = t[$THIN].r;
  let l;
  if (e.r && (l = rowChains.get(e)) === undefined)
    rowChains.set(e, l = new WeakMap);
  let o = l !== undefined ? l.get(t) : i.get(n);
  if (o === undefined || o.r !== r) {
    const n = r ? [] : {};
    chainRaws.add(n);
    thinWrap(n, e.rr, e);
    o = e.rr.map.get(n);
    if (l !== undefined)
      l.set(t, o);
  }
  if (i.get(n) !== o)
    i.set(n, o);
  if (o.c !== null || !o.w)
    chainTo(o, t);
  return o.p;
}
var thinChain = (e, n) => chainTo(e[$THIN], n);
function chainTo(e, n) {
  if (e.c === n)
    return;
  const t = e.c;
  e.c = n;
  giveWay(e, t === null);
}
function giveWay(e, n) {
  if (e.n !== null)
    for (const n of Reflect.ownKeys(e.n))
      put(e, e.n[n], () => DELEGATE);
  if (e.l ? e.k !== null : n && e.k !== null)
    put(e, e.k, e.l ? () => CHAINED : (e) => e + 1);
  if (e.cv !== null)
    put(e, e.cv, (e) => e + 1);
}
var overlays = (e) => e.ov ??= new Map;
function answered(e) {
  const n = e.rr.ov;
  if (n === undefined || userWrite)
    return;
  for (const [t, i] of n) {
    let r = t;
    while (r !== null && r !== e)
      r = r.u;
    if (r === null)
      continue;
    n.delete(t);
    if (t.c === null)
      i !== null && chainTo(t, i);
    else
      giveWay(t, true);
  }
}
function privatize(e) {
  const n = e.c[$THIN];
  overlays(e.rr).set(e, e.c);
  unchain(e, (t) => {
    const i = valueOf(n, t);
    return isWrappable(i) && !n.s && !isRawValue(i) ? unwrapThin(subChain(e, t, child(n, i))) : i;
  });
}
function chainSlot(e, n, t = true) {
  const i = e.rr.cm ??= new WeakMap;
  let r = i.get(n);
  if (r === undefined) {
    i.set(n, r = Array.isArray(n) ? [] : {});
    chainRaws.add(r);
    thinWrap(r, e.rr, e);
    chainTo(e.rr.map.get(r), n);
  } else if (t) {
    const t = e.rr.map.get(r);
    chainTo(t, n);
    answered(t);
  }
  return r;
}
function unchain(e, n = (n) => valueOf(e.c[$THIN], n)) {
  const t = e.c[$THIN];
  const fix = (e, t) => {
    if (e.le === DELEGATE)
      e.le = n(t);
    if (e.ue === DELEGATE)
      e.ue = n(t);
  };
  if (e.n !== null)
    for (const n of Reflect.ownKeys(e.n))
      fix(e.n[n], n);
  const row = (n) => e.l && L.ix(n) !== -2;
  for (const i of keysOf(t))
    if (e.n?.[i] === undefined && !row(i))
      nodeOf(e, i, n(i));
  for (const n of ownOf(e.v))
    if (e.n?.[n] === undefined && !row(n))
      nodeOf(e, n, ABSENT);
  if (e.l)
    L.unchain(e, keysOf(t), n);
  e.c = null;
  e.w = e.gone = true;
  if (e.cv !== null)
    put(e, e.cv, (e) => e + 1);
}
function replace(e, n) {
  if (n === e.v && e.n === null && e.k === null)
    return;
  for (const t of keysOf(e))
    if (!hasOwn.call(n, t))
      write(e, t, ABSENT);
  for (const t of ownOf(n))
    write(e, t, e.s ? n[t] : held(e, n[t]));
}
var ASYNC_SETTER = "[ASYNC_STORE_SETTER] Store setter callback returned a Promise. A store setter is a synchronous transaction: " + "the draft closes when the callback returns, so writes after an `await` are lost. " + "Move the await into an action() and call the setter from there.";
function thinSetter(e, n, t = true) {
  if (writeHook !== null)
    writeHook(e);
  const i = userWrite;
  userWrite = t;
  const r = L === null ? 0 : L.mark();
  const l = e[$THIN];
  scopes.push(scopeOf(l));
  writing++;
  const o = session, u = l.ws;
  l.ws = session = ++sessions;
  let f;
  try {
    f = n(e);
    if (false)
      ;
    if (f !== undefined && f !== e && isWrappable(f)) {
      const n = e[$THIN];
      replace(n, unwrapThin(f));
    }
  } finally {
    if (L !== null)
      L.close(r);
    if (!--writing && draftRead !== null)
      joinFuture(draftRead), draftRead = null;
    scopes.pop();
    session = o;
    l.ws = u;
    userWrite = i;
  }
  const s = heldHit;
  if (s !== null && writing === 0) {
    heldHit = null;
    if (!(s.R & REACTIVE_DIRTY)) {
      s.R = s.R & ~REACTIVE_CHECK | REACTIVE_DIRTY;
      insertIntoHeap(s, dirtyQueue);
      schedule();
    }
  }
}
var heldHit = null;
function rawThin(e) {
  if (!isWrappable(e) || isThin(e))
    return;
  markRaw(e);
}
function thinListRoot(e) {
  const n = e[$THIN];
  if (!n.r && n.c === null) {
    n.rr.map.set(n.v = [], n);
    n.r = true;
    if (n.l = !!n.rr.opt)
      L.root(n);
  }
}
function thinReconcile(e, n, t, i = 1) {
  reconcileTarget(e[$THIN], n, t, i);
}
var sentFor = null;
var sentSet = null;
function resent(e, n, t) {
  if (e.r) {
    if (n.length < 9)
      return n.includes(t);
    if (sentFor !== n)
      sentFor = n, sentSet = new Set(n);
    return sentSet.has(t);
  }
  for (const e in n)
    if (n[e] === t)
      return true;
  return false;
}
var curOf = (e, n) => !e.w && e.c === null ? seed(e, n) : valueOf(e, n);
function keyOf(e, n, t) {
  if (!isWrappable(t))
    return;
  const i = e.get(t);
  return i !== undefined && (i.w || i.c !== null) ? keyAt(n, i) : n(t);
}
function keyAt(e, n) {
  const t = e.k;
  if (t !== undefined && n.c === null && n.o === null) {
    const e = valueOf(n, t);
    if (e === ABSENT ? !(t in n.v) : e === null || typeof e !== "object")
      return e === ABSENT ? undefined : e;
  }
  return e(n.p);
}
var kept = (e, n, t, i, r) => e.rr === null && t.get(i)?.sv === r && !t.has(r) && !resent(e, n, i);
function merge2(e, n, t, i, r, l, o) {
  if (r === l) {
    if (isWrappable(l)) {
      const n = t.get(r);
      if (n?.w)
        n.ws = e.ws, reconcileTarget(n, l, i, 0), n.w = false;
    }
    return l;
  }
  if (typeof l !== "object" || l === null)
    return l;
  if (e.rr === null && t.get(r) === undefined && !isThin(l))
    return l;
  if (kept(e, n, t, r, l))
    return r;
  if (e.rr !== null && isThin(l) && l[$THIN].rr !== e.rr)
    return chainSlot(e, l);
  if (isThin(l) && isThin(l = held(e, l)))
    return l;
  if (r === l || !isWrappable(r) || !isWrappable(l) || Array.isArray(r) !== Array.isArray(l))
    return l;
  const u = t.get(r);
  if (u === undefined || u.c !== null || t.has(l) || resent(e, n, r))
    return l;
  if (!u.d && i !== null && e.rr === null && !o)
    return l;
  if (i !== null && !o) {
    const e = u.w || u.c !== null ? keyAt(i, u) : i(r);
    if (e !== undefined && e !== i(l))
      return l;
  }
  u.ws = e.ws;
  reconcileTarget(u, l, i, 0);
  if (e.rr === null)
    u.sv = l;
  return r;
}
function reconcileTarget(e, n, t, i) {
  const r = e.p;
  if (i === 1 && e.rr !== null) {
    if (isThin(n) && n[$THIN].rr !== e.rr)
      return chainTo(e, n), answered(e);
    if (e.c !== null)
      unchain(e);
  }
  n = unwrapThin(n);
  if (n === e.v && e.n === null && !(e.l && (e.k !== null || e.da !== null)))
    return;
  if (i && t !== null) {
    const l = t(r);
    if (l !== undefined && l !== t(n)) {
      if (i > 1)
        throw new Error("");
      return replace(e, n);
    }
  }
  if (e.s && e.rr === null) {
    if (e.r) {
      const t = valueOf(e, "length");
      for (let t = 0;t < n.length; t++)
        rawThin(n[t]), write(e, t, n[t]);
      for (let i = n.length;i < t; i++)
        write(e, i, ABSENT);
      write(e, "length", n.length);
    } else {
      for (const t of keysOf(e))
        if (!hasOwn.call(n, t))
          write(e, t, ABSENT);
      for (const t of ownOf(n))
        rawThin(n[t]), write(e, t, n[t]);
    }
    return;
  }
  const l = e.rr?.map ?? targets;
  if (e.r) {
    const i = curOf(e, "length");
    const r = sentFor, o = sentSet;
    const u = bumpFor, f = bumped;
    if (e.rr === null)
      bumpFor = e, bumped = false;
    let s = null;
    let c = null;
    let a = null;
    let d = null;
    for (let r = 0;r < n.length; r++) {
      const o = n[r];
      let u = r >= i ? ABSENT : d !== null ? d[r] : undefined;
      if (r < i && d === null)
        u = !e.w && e.c === null && (u = e.v[r]) !== undefined ? u : curOf(e, r);
      let f = r < i ? u : undefined;
      if (f === o && (typeof o !== "object" || o === null || !l.get(o)?.w))
        continue;
      if (kept(e, n, l, f, o))
        continue;
      const O = t !== null && isWrappable(o) ? t(o) : undefined;
      if (O !== undefined && (a !== null && r < i ? a[r] : keyOf(l, t, f)) !== O) {
        if (s === null) {
          s = new Map;
          a = [];
          d = [];
          for (let n = r;n < i; n++) {
            const i = d[n] = n === r ? u : curOf(e, n);
            const o = keyOf(l, t, i);
            a[n] = o;
            if (o !== undefined && !s.has(o))
              s.set(o, i);
          }
          if (e.l)
            c = L.made(e, s, (e) => keyOf(l, t, e));
          if (guessed !== null && e.rr?.opt && famGuessing(e.rr)) {
            for (const n of e.rr.live)
              if (n !== e && hasGuess(n)) {
                const e = keyOf(l, t, n.v);
                if (e !== undefined && !s.has(e))
                  s.set(e, n.v);
              }
          }
        }
        f = s.get(O);
      }
      const h = holdIn;
      if (c?.has(f))
        holdIn = L.hold(e);
      const E = merge2(e, n, l, t, f, o, O !== undefined);
      holdIn = h;
      if (e.rr !== null)
        write(e, r, E);
      else if (!Object.is(u, E))
        write(e, r, E, u);
    }
    sentFor = r, sentSet = o;
    for (let t = n.length;t < i; t++)
      write(e, t, ABSENT);
    if (bumpFor === e) {
      const n = bumped;
      bumpFor = u, bumped = f;
      if (n && e.k !== null)
        put(e, e.k, (e) => e + 1);
    }
    write(e, "length", n.length);
    return;
  }
  if (e.c !== null) {
    for (const t of keysOf(e))
      if (!hasOwn.call(n, t))
        write(e, t, ABSENT);
  } else {
    for (const t of e.mk ??= ownOf(e.v))
      if (!hasOwn.call(n, t))
        write(e, t, ABSENT);
    const t = e.n;
    if (t !== null && e.x) {
      for (const i of Reflect.ownKeys(t))
        if (!hasOwn.call(e.v, i) && !hasOwn.call(n, i))
          write(e, i, ABSENT);
    }
  }
  const o = ownOf(n);
  const u = Object.keys(n).length !== o.length;
  for (const i of o) {
    const r = curOf(e, i);
    const o = n[i];
    if (u && !propertyIsEnumerable.call(n, i)) {
      if (!(r instanceof Box && !r.d.enumerable && Object.is(r.d.value, o)))
        write(e, i, new Box({
          value: o,
          writable: true,
          enumerable: false,
          configurable: true
        }));
    } else if (typeof o !== "object" || o === null) {
      if (r !== o)
        write(e, i, o, e.rr === null ? r : write);
    } else if (r !== o || l.get(o)?.w) {
      const u = merge2(e, n, l, t, r === ABSENT ? undefined : r, o);
      if (e.rr !== null)
        write(e, i, u);
      else if (!Object.is(r, u))
        write(e, i, u, r);
    }
  }
  const f = protoOf(n);
  if (e.c === null && f !== protoNow(e))
    put(e, protoNode(e), () => f), e.w = true;
}

// node_modules/@solidjs/signals/dist/prod/store/thinProjection.js
var thinAsk = null;
var protoOf2 = Object.getPrototypeOf;
function wrapDraft(e, t, n, r, o, i) {
  const mutate = (e) => {
    if (!t())
      return true;
    setWriteOverride(true);
    const r = question;
    if (i !== undefined)
      setQuestion(i());
    try {
      n ? n(e) : e();
    } finally {
      setWriteOverride(false);
      setQuestion(r);
    }
    if (o)
      o();
    return true;
  };
  const read = (e) => {
    setWriteOverride(true);
    try {
      return e();
    } finally {
      setWriteOverride(false);
    }
  };
  const s = {
    get(s, l) {
      const a = read(() => e[l]);
      return !r && l !== $THIN && isWrappable(a) ? wrapDraft(a, t, n, false, o, i) : a;
    },
    has: (t, n) => read(() => (n in e)),
    set: (t, n, r) => mutate(() => {
      e[n] = r;
    }),
    deleteProperty: (t, n) => mutate(() => {
      delete e[n];
    }),
    ownKeys: () => read(() => Reflect.ownKeys(e)),
    getPrototypeOf: () => protoOf2(e),
    getOwnPropertyDescriptor(t, n) {
      const r = read(() => Reflect.getOwnPropertyDescriptor(e, n));
      if (r) {
        r.configurable = n !== "length" || !Array.isArray(t);
        if (!r.configurable)
          r.writable = true;
      }
      return r;
    },
    defineProperty: (t, n, r) => mutate(() => {
      Reflect.defineProperty(e, n, r);
    })
  };
  return new Proxy(Array.isArray(e) ? [] : {}, s);
}
function cloneState(e, t) {
  return t ? Array.isArray(e) ? e.slice() : {
    ...e
  } : JSON.parse(JSON.stringify(e));
}
function wakeFamily(e) {
  const t = e.node;
  const n = new NotReadyError(t);
  e.Tt = true;
  const r = thinAsk?.(e);
  forEachFamilyNode(e, (e) => {
    if (e.o === null || r?.(e))
      return;
    addPendingSource(e, t);
    propagateStatus(e, STATUS_PENDING, n);
  });
}
function errorFamily(e, t) {
  forEachFamilyNode(e, (e) => {
    if (e.o === null)
      return;
    forEachDependent(e, (e) => {
      e.m & STATUS_ERROR && e.T.U === t || enqueueSub(e);
    });
  });
  schedule();
}
function settleFamily(e) {
  if (!e.Tt)
    return;
  e.Tt = false;
  const t = e.node;
  forEachFamilyNode(e, (e) => {
    if (e.o !== null)
      settlePendingSource(e, t);
  });
  insertSubs(t);
}
function familyStatus(e, t) {
  if (e & STATUS_PENDING)
    wakeFamily(this);
  else if (!e)
    settleFamily(this);
  else if (e & STATUS_ERROR)
    errorFamily(this, t);
}

class Live extends Set {
  get size() {
    const read = (e) => e?.o != null;
    for (const e of this)
      if (read(e.k) || [e.n, e.h].some((e) => e && Object.values(e).some(read)))
        return 1;
    return 0;
  }
}
function forEachFamilyNode(e, t) {
  for (const n of e.live) {
    const e = n.n;
    if (e !== null)
      for (const n of Reflect.ownKeys(e))
        t(e[n]);
    const r = n.h;
    if (r !== null)
      for (const e of Reflect.ownKeys(r))
        t(r[e]);
    if (n.k !== null)
      t(n.k);
  }
}
function runProjectionComputed(e, t, n, r, o) {
  const i = getOwner();
  const s = e[$THIN];
  const l = s.rr;
  const a = l.run = (l.run || 0) + 1;
  if (observeFlightHook && (l.Tt || l.w)) {
    l.w = 0;
    i.l &= ~CONFIG_VERDICT;
    if (passLane?._parent.Pe === passLane)
      setPassLane(null);
  }
  let c;
  const u = i.Ie ? cloneState(s.v, s.s) : null;
  const asking = () => question || (i.T !== null && i.T.Ee !== null ? i.T.ce : 0);
  const f = wrapDraft(e, () => l.run === a && !isDisposed(i), o, s.s, () => {
    if (!(i.m & STATUS_PENDING) && !i.Ie)
      schedule();
  }, asking);
  const S = a === 1;
  const pass = () => thinSetter(f, (n) => {
    c = t(u ?? n);
    const commit = (t, o = 1) => {
      if (u && (t === undefined || t === u))
        t = cloneState(u, s.s);
      if (t !== n && t !== undefined) {
        const write = () => {
          const n = question;
          setQuestion(asking());
          try {
            thinSetter(e, (e) => (Array.isArray(t) && !isThin(t) && thinListRoot(e), thinReconcile(e, t, l.key ?? null)), false);
          } finally {
            setQuestion(n);
          }
        };
        r ? r(write, t) : write();
      }
      if ((!S || !(i.m & STATUS_UNINITIALIZED)) && !(laneServedHook && i.m & STATUS_PENDING && laneServedHook(i, null, true)))
        settleFamily(l);
      if (o)
        insertSubs(i);
    };
    const land = (e, t, n) => landBySetter(i, e, commit, t, n);
    const o = handleAsync(i, c, land, (e, t) => {
      if (S && i.m & STATUS_UNINITIALIZED)
        return;
      if (t)
        wakeFamily(l);
      else
        errorFamily(l, e);
    });
    if (!i.Ie)
      commit(o, i.m & (STATUS_PENDING | STATUS_ERROR));
  }, false);
  try {
    S ? thinRunDirect(pass) : pass();
  } catch (e) {
    if (!S)
      e instanceof NotReadyError ? wakeFamily(l) : errorFamily(l, e);
    throw e;
  }
  if (i.m & STATUS_PENDING && i.T.Ee !== null && !i.Ie && !S)
    wakeFamily(l);
  return i;
}
function createProjectionInternal(e, t, n, r) {
  t ||= {};
  let o = null;
  if (isThin(t)) {
    o = t;
    const e = t[$THIN].v;
    t = Array.isArray(e) ? [] : Object.create(Object.getPrototypeOf(e));
  }
  const i = n?.key === undefined ? "id" : n.key;
  const s = {
    map: new WeakMap,
    node: null,
    live: new Live,
    st: familyStatus,
    It: !!n?.shallow,
    opt: r,
    key: typeof i === "function" ? i : i === null ? null : (e) => isWrappable(e) ? e[i] : undefined
  };
  const l = thinWrap(t, s);
  if (o !== null)
    thinChain(l, o);
  if (s.It) {
    l[$THIN].s = true;
    markRawIngest(t);
  }
  let a;
  if (n?.seedLoadingValue)
    a = {
      loadingValue: undefined
    };
  if (e) {
    const t = computed(() => {
      if (!s.node)
        s.node = getOwner();
      runProjectionComputed(l, e);
    }, a);
    t.l &= ~CONFIG_AUTO_DISPOSE;
    s.node = t;
    t.rr = s;
  }
  return l;
}
function createThinProjection(e, t, n) {
  return createProjectionInternal(e, t, n);
}
GlobalQueue.k = (e) => (e.O?.rr?.node?.m & STATUS_PENDING) !== 0;

// node_modules/@solidjs/signals/dist/prod/store/index.js
function createProjection(e, t, r) {
  return createThinProjection(e, t, r);
}
var keyFns = new Map;
// node_modules/@solidjs/signals/dist/prod/flatten.js
function flatten(r, t) {
  if (typeof r === "function" && !r.length) {
    if (t?.doNotUnwrap)
      return r;
    do {
      r = r();
    } while (typeof r === "function" && !r.length);
  }
  if (t?.skipNonRendered && (r == null || r === true || r === false || r === ""))
    return;
  if (Array.isArray(r)) {
    let e = [];
    if (flattenArray(r, e, t)) {
      return () => {
        let r = [];
        flattenArray(e, r, {
          ...t,
          doNotUnwrap: false
        });
        return r;
      };
    }
    return e;
  }
  return r;
}
function flattenArray(r, t = [], e) {
  let o = null;
  let f = false;
  for (let n = 0;n < r.length; n++) {
    try {
      let o = r[n];
      if (typeof o === "function" && !o.length) {
        if (e?.doNotUnwrap) {
          t.push(o);
          f = true;
          continue;
        }
        do {
          o = o();
        } while (typeof o === "function" && !o.length);
      }
      if (Array.isArray(o)) {
        f = flattenArray(o, t, e) || f;
      } else if (e?.skipNonRendered && (o == null || o === true || o === false || o === "")) {} else
        t.push(o);
    } catch (r) {
      if (!(r instanceof NotReadyError))
        throw r;
      o = r;
    }
  }
  if (o)
    throw o;
  return f;
}
// node_modules/@solidjs/signals/dist/prod/store/utils.js
function trueFn() {
  return true;
}
var SOURCE_PLAIN = 0;
var SOURCE_OMIT = 1;
var SOURCE_PROXY = 2;
var SOURCE_MEMO = 3;
var SOURCE_MERGE = 4;
var EMPTY = Object.freeze({});
function leafOf(e, n) {
  return n === SOURCE_MEMO ? (e = e()) || EMPTY : e;
}

class OmitView {
  source;
  kind;
  hidden;
  table = 0;
  keys = undefined;
  descs = undefined;
  constructor(e, n, t) {
    this.source = e;
    this.kind = n;
    this.hidden = t;
  }
}
function isHidden(e, n) {
  const t = e.hidden;
  return typeof t === "function" ? t(n) : t.includes(n);
}
function combineHidden(e, n) {
  if (typeof e !== "function" && typeof n !== "function") {
    const t = e.slice();
    for (let e = 0;e < n.length; e++)
      t.push(n[e]);
    return t;
  }
  return (t) => (typeof e === "function" ? e(t) : e.includes(t)) || (typeof n === "function" ? n(t) : n.includes(t));
}
function viewSource(e) {
  return leafOf(e.source, e.kind);
}
function recordOf(e) {
  return e[$RECORD];
}
function leafKeys(e, n) {
  if (n === SOURCE_PLAIN)
    return Object.keys(e);
  if (n === SOURCE_PROXY || e[$PROXY] === e) {
    const n = e[$THIN];
    return n?.p === e ? storeKeys(n) : Reflect.ownKeys(e);
  }
  return Object.keys(e);
}
function sourceKeys(e, n) {
  if (n === SOURCE_OMIT) {
    if (e.kind === SOURCE_MERGE)
      return mergeKeysOf(e.source, false, e);
    const n = leafKeys(viewSource(e), e.kind);
    const t = [];
    for (let r = 0;r < n.length; r++)
      if (!isHidden(e, n[r]))
        t.push(n[r]);
    return t;
  }
  return leafKeys(leafOf(e, n), n);
}
function sourceHas(e, n, t) {
  if (n === SOURCE_OMIT) {
    if (isHidden(e, t))
      return false;
    return e.kind === SOURCE_MERGE ? mergeHas(e.source, t) : (t in viewSource(e));
  }
  return t in leafOf(e, n);
}
function sourceGet(e, n, t) {
  if (n === SOURCE_OMIT) {
    if (isHidden(e, t))
      return;
    return e.kind === SOURCE_MERGE ? mergeGet(e.source, t) : viewSource(e)[t];
  }
  return leafOf(e, n)[t];
}
function entryHasStaticKeys(e, n) {
  if (n === SOURCE_PLAIN)
    return true;
  if (n !== SOURCE_OMIT)
    return false;
  if (e.kind === SOURCE_PLAIN)
    return true;
  return e.kind === SOURCE_MERGE && mergeHasStaticKeys(e.source);
}
function mergeHasStaticKeys(e) {
  const { sources: n, kinds: t } = e;
  for (let e = 0;e < n.length; e++)
    if (!entryHasStaticKeys(n[e], t[e]))
      return false;
  return true;
}
function hasStaticKeys(e) {
  if (!($PROXY in e))
    return true;
  const n = recordOf(e);
  if (n instanceof MergeView)
    return mergeHasStaticKeys(n);
  return n !== undefined && entryHasStaticKeys(n, SOURCE_OMIT);
}
function isStatic(e, n) {
  if ($PROXY in e) {
    if (viewOf(e) === undefined)
      return false;
    const t = Reflect.getOwnPropertyDescriptor(e, n);
    return t === undefined ? hasStaticKeys(e) : t.get === undefined;
  }
  const t = Reflect.getOwnPropertyDescriptor(e, n);
  return t === undefined || t.get === undefined && t.set === undefined;
}
function accessorDescriptor(e, n = true) {
  return {
    configurable: true,
    enumerable: n,
    get: e,
    set: trueFn
  };
}
function sourceDescriptor(e, n, t, r = false) {
  if (n === SOURCE_OMIT) {
    if (isHidden(e, t))
      return;
    return sourceDescriptor(e.source, e.kind, t, r);
  }
  if (n === SOURCE_MERGE)
    return mergeDescriptor(e, t);
  if (n === SOURCE_MEMO) {
    return r || t in leafOf(e, n) ? accessorDescriptor(() => leafOf(e, n)[t]) : undefined;
  }
  if (n === SOURCE_PROXY) {
    if (recordOf(e) !== undefined)
      return Reflect.getOwnPropertyDescriptor(e, t);
    return r || t in e ? accessorDescriptor(() => e[t]) : undefined;
  }
  const i = Reflect.getOwnPropertyDescriptor(e, t);
  if (i === undefined)
    return;
  if (i.get !== undefined || i.set !== undefined)
    return accessorDescriptor(() => e[t], i.enumerable);
  if (i.configurable)
    return i;
  return {
    configurable: true,
    enumerable: i.enumerable,
    writable: true,
    value: i.value
  };
}
function sourceEnumerableKeys(e, n) {
  {
    if (e.kind === SOURCE_MERGE)
      return mergeEnumerableKeys(e.source, e);
    const n = ownEnumerableKeys(viewSource(e));
    const t = [];
    for (let r = 0;r < n.length; r++)
      if (!isHidden(e, n[r]))
        t.push(n[r]);
    return t;
  }
}

class MergeView {
  sources;
  kinds;
  table = 0;
  keys = undefined;
  descs = undefined;
  constructor(e, n) {
    this.sources = e;
    this.kinds = n;
  }
}
function viewOf(e) {
  return e && $PROXY in e ? e[$RECORD] : undefined;
}
function resolvedTable(e) {
  if (!e || !($PROXY in e))
    return;
  const n = recordOf(e);
  if (n instanceof OmitView)
    return omitTable(n);
  return n === undefined ? undefined : mergeTable(n);
}
function mergeTable(e) {
  let n = e.table;
  if (typeof n !== "object") {
    const { sources: t, kinds: r } = e;
    for (let n = 0;n < t.length; n++) {
      if (!entryHasStaticKeys(t[n], r[n])) {
        e.table = null;
        return;
      }
    }
    n = new Map;
    collectTable(n, e, undefined);
    e.table = n;
  }
  return n === null ? undefined : n;
}
function collectTable(e, n, t) {
  const { sources: r, kinds: i } = n;
  for (let n = 0;n < r.length; n++) {
    const f = r[n];
    if (i[n] === SOURCE_OMIT) {
      if (f.kind === SOURCE_MERGE) {
        if (t === undefined)
          t = [f];
        else
          t.push(f);
        collectTable(e, f.source, t);
        t.pop();
        continue;
      }
      const n = f.source;
      const r = Reflect.ownKeys(n);
      for (let i = 0;i < r.length; i++) {
        const u = r[i];
        if (!isHidden(f, u) && !hiddenByAny(t, u))
          tableSet(e, u, n);
      }
    } else {
      const n = Reflect.ownKeys(f);
      for (let r = 0;r < n.length; r++) {
        const i = n[r];
        if (!hiddenByAny(t, i))
          tableSet(e, i, f);
      }
    }
  }
}
function hiddenByAny(e, n) {
  if (e !== undefined) {
    for (let t = e.length - 1;t >= 0; t--)
      if (isHidden(e[t], n))
        return true;
  }
  return false;
}
function tableSet(e, n, t) {
  if (e.has(n))
    e.delete(n);
  e.set(n, t);
}
function omitTable(e) {
  let n = e.table;
  if (typeof n !== "object") {
    const t = e.source;
    if (e.kind === SOURCE_MERGE) {
      if (!mergeHasStaticKeys(t)) {
        e.table = null;
        return;
      }
      n = new Map;
      collectTable(n, t, [e]);
    } else if (e.kind === SOURCE_PLAIN) {
      n = new Map;
      const r = Reflect.ownKeys(t);
      for (let i = 0;i < r.length; i++) {
        const f = r[i];
        if (!isHidden(e, f))
          n.set(f, t);
      }
    } else {
      e.table = null;
      return;
    }
    e.table = n;
  }
  return n === null ? undefined : n;
}
var propertyIsEnumerable2 = Object.prototype.propertyIsEnumerable;
function tableOwnKeys(e, n) {
  let t = e.keys;
  if (t === undefined) {
    t = e.keys = [];
    for (const [e, r] of n)
      if (propertyIsEnumerable2.call(r, e))
        t.push(e);
  }
  return t;
}
function tableDescriptor(e, n, t) {
  const r = n.get(t);
  if (r === undefined)
    return;
  let i = e.descs;
  if (i === undefined)
    i = e.descs = new Map;
  let f = i.get(t);
  if (f === undefined) {
    f = sourceDescriptor(r, SOURCE_PLAIN, t);
    if (f === undefined)
      return;
    i.set(t, f);
    return f;
  }
  if (f.get !== undefined)
    return f;
  return {
    configurable: true,
    enumerable: f.enumerable,
    writable: f.writable,
    value: r[t]
  };
}
var READS_FOR_TABLE = 16;
function mergeReadTable(e) {
  const n = e.table;
  if (typeof n === "object")
    return n === null ? undefined : n;
  if (n + 1 < READS_FOR_TABLE) {
    e.table = n + 1;
    return;
  }
  return mergeTable(e);
}
function omitReadTable(e) {
  const n = e.table;
  if (typeof n === "object")
    return n === null ? undefined : n;
  if (n + 1 < READS_FOR_TABLE) {
    e.table = n + 1;
    return;
  }
  return omitTable(e);
}
function tableOf(e) {
  const n = e.table;
  return typeof n === "object" && n !== null ? n : undefined;
}
var MISSING = Symbol();
function mergeLookup(e, n) {
  const t = tableOf(e);
  if (t !== undefined) {
    const e = t.get(n);
    return e === undefined ? MISSING : e[n];
  }
  const { sources: r, kinds: i } = e;
  for (let e = r.length - 1;e >= 0; e--) {
    const t = i[e];
    if (t === SOURCE_PLAIN) {
      const t = r[e];
      if (n in t)
        return t[n];
      continue;
    }
    if (t === SOURCE_OMIT) {
      const t = r[e];
      if (isHidden(t, n))
        continue;
      if (t.kind === SOURCE_MERGE) {
        const e = mergeLookup(t.source, n);
        if (e !== MISSING)
          return e;
        continue;
      }
      const i = viewSource(t);
      if (n in i)
        return i[n];
    } else {
      const i = leafOf(r[e], t);
      if (n in i)
        return i[n];
    }
  }
  return MISSING;
}
function mergeGet(e, n) {
  const t = mergeLookup(e, n);
  return t === MISSING ? undefined : t;
}
function mergeHas(e, n) {
  const t = tableOf(e);
  if (t !== undefined)
    return t.has(n);
  const { sources: r, kinds: i } = e;
  for (let e = r.length - 1;e >= 0; e--)
    if (sourceHas(r[e], i[e], n))
      return true;
  return false;
}
function mergeDescriptor(e, n) {
  const t = tableOf(e);
  if (t !== undefined)
    return tableDescriptor(e, t, n);
  const { sources: r, kinds: i } = e;
  for (let t = r.length - 1;t >= 0; t--) {
    if (!sourceHas(r[t], i[t], n))
      continue;
    return sourceDescriptor(r[t], i[t], n, true) ?? accessorDescriptor(() => mergeGet(e, n));
  }
  return;
}
function mergeKeysOf(e, n, t) {
  const r = [];
  collectKeys(e, t === undefined ? undefined : [t], n, r, null);
  return r;
}
function collectKeys(e, n, t, r, i) {
  const { sources: f, kinds: u } = e;
  for (let e = 0;e < f.length; e++) {
    let o = f[e], c = u[e];
    let s;
    if (c === SOURCE_OMIT) {
      if (o.kind === SOURCE_MERGE) {
        if (n === undefined)
          n = [o];
        else
          n.push(o);
        collectKeys(o.source, n, t, r, i);
        n.pop();
        continue;
      }
      s = o;
      c = o.kind;
      o = o.source;
    }
    o = leafOf(o, c);
    const d = t ? ownEnumerableKeys(o) : leafKeys(o, c);
    for (let e = 0;e < d.length; e++) {
      const t = d[e];
      if (s !== undefined && isHidden(s, t))
        continue;
      if (hiddenByAny(n, t))
        continue;
      addKey(r, i, t, o);
    }
  }
}
function addKey(e, n, t, r) {
  const i = e.indexOf(t);
  if (i !== -1) {
    e.splice(i, 1);
    if (n !== null)
      n.splice(i, 1);
  }
  e.push(t);
  if (n !== null)
    n.push(r);
}
function mergeEnumerableKeys(e, n) {
  const t = mergeTable(e);
  if (t === undefined)
    return mergeKeysOf(e, true, n);
  const r = tableOwnKeys(e, t);
  if (n === undefined)
    return r;
  const i = [];
  for (let e = 0;e < r.length; e++)
    if (!isHidden(n, r[e]))
      i.push(r[e]);
  return i;
}
var mergeTraps = {
  get(e, n, t) {
    if (typeof n === "symbol") {
      if (n === $PROXY)
        return t;
      if (n === $RECORD)
        return e;
      if (n === $TARGET || n === $THIN)
        return;
    }
    const r = e.table;
    let i;
    if (typeof r !== "object") {
      if (r + 1 < READS_FOR_TABLE) {
        e.table = r + 1;
        const { sources: t, kinds: i } = e;
        for (let r = t.length - 1;r >= 0; r--) {
          if (i[r] !== SOURCE_PLAIN)
            return mergeGet(e, n);
          const f = t[r][n];
          if (f !== undefined || n in t[r])
            return f;
        }
        return;
      }
      i = mergeTable(e);
      if (i === undefined)
        return mergeGet(e, n);
    } else if (r === null)
      return mergeGet(e, n);
    else
      i = r;
    const f = i.get(n);
    return f === undefined ? undefined : f[n];
  },
  has(e, n) {
    if (n === $PROXY)
      return true;
    if (n === $TARGET || n === $RECORD)
      return false;
    const t = mergeReadTable(e);
    if (t !== undefined)
      return t.has(n);
    return mergeHas(e, n);
  },
  set: trueFn,
  deleteProperty: trueFn,
  getOwnPropertyDescriptor(e, n) {
    if (n === $PROXY || n === $TARGET || n === $RECORD)
      return;
    const t = mergeReadTable(e);
    if (t !== undefined)
      return tableDescriptor(e, t, n);
    return mergeDescriptor(e, n);
  },
  ownKeys(e) {
    return mergeEnumerableKeys(e);
  }
};
var omitTraps = {
  get(e, n, t) {
    if (n === $PROXY)
      return t;
    if (n === $RECORD)
      return e;
    if (n === $TARGET || n === $THIN)
      return;
    if (e.kind === SOURCE_MERGE) {
      const t = omitReadTable(e);
      if (t !== undefined) {
        const e = t.get(n);
        return e === undefined ? undefined : e[n];
      }
      if (isHidden(e, n))
        return;
      return mergeGet(e.source, n);
    }
    if (isHidden(e, n))
      return;
    return viewSource(e)[n];
  },
  has(e, n) {
    if (n === $PROXY)
      return true;
    if (n === $TARGET || n === $RECORD)
      return false;
    if (e.kind === SOURCE_MERGE) {
      const t = omitReadTable(e);
      if (t !== undefined)
        return t.has(n);
      if (isHidden(e, n))
        return false;
      return mergeHas(e.source, n);
    }
    if (isHidden(e, n))
      return false;
    return n in viewSource(e);
  },
  set: trueFn,
  deleteProperty: trueFn,
  getOwnPropertyDescriptor(e, n) {
    if (n === $PROXY || n === $TARGET || n === $RECORD)
      return;
    if (e.kind === SOURCE_MERGE) {
      const t = omitReadTable(e);
      if (t !== undefined)
        return tableDescriptor(e, t, n);
    }
    return sourceDescriptor(e, SOURCE_OMIT, n);
  },
  ownKeys(e) {
    if (e.kind === SOURCE_MERGE) {
      const n = omitTable(e);
      if (n !== undefined)
        return tableOwnKeys(e, n);
      return sourceEnumerableKeys(e);
    }
    const n = Reflect.ownKeys(viewSource(e));
    const t = [];
    for (let r = 0;r < n.length; r++)
      if (!isHidden(e, n[r]))
        t.push(n[r]);
    return t;
  }
};
function merge3(...e) {
  if (e.length === 1 && typeof e[0] !== "function")
    return e[0];
  const n = new Array(e.length);
  const t = new Array(e.length);
  let r = 0;
  let i = undefined;
  let f = 0;
  for (let u = 0;u < e.length; u++) {
    const o = e[u];
    if (!o)
      continue;
    f++;
    i = o;
    if (typeof o === "function") {
      n[r] = createMemo(o);
      t[r++] = SOURCE_MEMO;
      continue;
    }
    if ($PROXY in o) {
      const e = recordOf(o);
      if (e instanceof MergeView) {
        for (let i = 0;i < e.sources.length; i++) {
          n[r] = e.sources[i];
          t[r++] = e.kinds[i];
        }
      } else if (e !== undefined) {
        n[r] = e;
        t[r++] = SOURCE_OMIT;
      } else {
        n[r] = o;
        t[r++] = SOURCE_PROXY;
      }
      continue;
    }
    n[r] = o;
    t[r++] = SOURCE_PLAIN;
  }
  if (r !== n.length) {
    n.length = r;
    t.length = r;
  }
  if (SUPPORTS_PROXY) {
    if (f === 1 && typeof i !== "function")
      return i;
    return new Proxy(new MergeView(n, t), mergeTraps);
  }
  const u = Object.create(null);
  let o = false;
  let c = n.length - 1;
  for (let e = c;e >= 0; e--) {
    const t = n[e];
    if (!t) {
      e === c && c--;
      continue;
    }
    const r = Object.getOwnPropertyNames(t);
    for (let n = r.length - 1;n >= 0; n--) {
      const i = r[n];
      if (i === "__proto__" || i === "constructor")
        continue;
      if (!u[i]) {
        o = o || e !== c;
        const n = Object.getOwnPropertyDescriptor(t, i);
        u[i] = n.get ? {
          enumerable: true,
          configurable: true,
          get: n.get.bind(t)
        } : n;
      }
    }
  }
  if (!o)
    return n[c];
  const s = {};
  const d = Object.keys(u);
  for (let e = d.length - 1;e >= 0; e--) {
    const n = d[e], t = u[n];
    if (t.get)
      Object.defineProperty(s, n, t);
    else
      s[n] = t.value;
  }
  return s;
}
function omit(e, ...n) {
  let t = n.length === 1 && typeof n[0] === "function" ? n[0] : n;
  if (SUPPORTS_PROXY) {
    let n = e;
    let r = SOURCE_PLAIN;
    if (typeof e === "function")
      r = SOURCE_MEMO;
    else if ($PROXY in e) {
      r = SOURCE_PROXY;
      const i = recordOf(e);
      if (i instanceof OmitView) {
        n = i.source;
        r = i.kind;
        t = combineHidden(i.hidden, t);
      } else if (i !== undefined) {
        n = i;
        r = SOURCE_MERGE;
      }
    }
    return new Proxy(new OmitView(n, r, t), omitTraps);
  }
  const r = {};
  const i = Object.getOwnPropertyNames(e);
  const f = typeof t === "function" ? t : t.length > 4 && i.length > t.length ? ((e) => (n) => e.has(n))(new Set(t)) : (e) => t.includes(e);
  for (const n of i) {
    if (!f(n)) {
      const t = Object.getOwnPropertyDescriptor(e, n);
      if (!t.get && !t.set && t.enumerable && t.writable && t.configurable) {
        r[n] = t.value;
      } else if (t.get || t.set) {
        Object.defineProperty(r, n, {
          enumerable: t.enumerable,
          configurable: true,
          get: t.get && t.get.bind(e),
          set: t.set && t.set.bind(e)
        });
      } else
        Object.defineProperty(r, n, t);
    }
  }
  return r;
}
// node_modules/solid-js/dist/solid.js
var LIVE_SOURCE$1 = Symbol.for("solid.LiveSource");
var IS_DEV = false;
var $DEVCOMP = Symbol(0);
function createContext2(defaultValue, options) {
  const id = Symbol(options && options.name || "");
  function provider(props) {
    const value = props.value;
    const c = createMemo((p) => (p || setContext(provider, value), props.children), {
      lazy: true
    });
    return createMemo((p) => (p || setContext(provider, value), flatten(c())), {
      lazy: true,
      sync: true
    });
  }
  provider.id = id;
  provider.defaultValue = defaultValue;
  return provider;
}
function useContext(context) {
  return getContext(context);
}
function children(fn) {
  const c = createMemo(fn, {
    lazy: true
  });
  const memo = createMemo(() => flatten(c()), {
    lazy: true,
    sync: true
  });
  memo.toArray = () => {
    const v = memo();
    return Array.isArray(v) ? v : v != null ? [v] : [];
  };
  return memo;
}
var NoHydrateContext = {
  id: Symbol("NoHydrateContext"),
  defaultValue: false
};
var sharedConfig = {
  hydrating: false,
  registry: undefined,
  done: false
};
function isHydrating() {
  return sharedConfig.hydrating && (!sharedConfig.isClaiming || sharedConfig.isClaiming());
}
var _createMemo;
var _createEffect;
var _hydrateStoreLike;
var latchedOnce = new WeakSet;
var LIVE_SOURCE = Symbol.for("solid.LiveSource");
var LIVE_RESUME_FROM = Symbol.for("solid.LiveResumeFrom");
var LIVE_LOCAL = Symbol.for("solid.LiveLocal");
var openScopes = new Set;
var liveGates = new Map;
var nodeGate = new WeakMap;
var createMemo2 = (...args) => {
  return (_createMemo || createMemo)(...args);
};
var createSignal2 = createSignal;
var createProjection2 = (...args) => {
  return sharedConfig.hydrating ? _hydrateStoreLike(createProjection, args[0], args[1] ?? {}, args[2]) : createProjection(...args);
};
var createRoot2 = createRoot;
var createRenderEffect2 = createRenderEffect;
var createEffect2 = (...args) => (_createEffect || createEffect)(...args);
var _fragments = new Map;
var _truncated = new Set;
var _revealSubs = new Set;
var _truncationRejectors = new Map;
function createComponent(Comp, props, name, loc) {
  return untrack(() => Comp(props || {}));
}
var counter = 0;
function createUniqueId() {
  return sharedConfig.hydrating ? sharedConfig.getNextContextId() : `cl-${counter++}`;
}
var COMPONENT_BINDING = /* @__PURE__ */ Symbol.for("solid.component-binding");
var FLIGHT = /* @__PURE__ */ Symbol("solid.dynamic-flight");
function bindingOf(value) {
  return value?.[COMPONENT_BINDING] || undefined;
}
function dynamicCore(source, options, tagArm) {
  if (options?.static)
    return staticDynamic(untrack(source), tagArm);
  const sites = new Set;
  let deliveredAddress;
  let kept;
  const resolveBinding = (next, prev) => {
    const binding = bindingOf(next);
    if (!binding)
      return next;
    deliveredAddress = binding.address;
    const prevBinding = bindingOf(prev);
    if (prevBinding && prevBinding.component === binding.component) {
      for (const deliver of sites)
        deliver(binding.address);
      kept = prev;
      return prev;
    }
    return next;
  };
  const sameInstance = (prev, next) => {
    if (next === kept) {
      kept = undefined;
      if (prev === next)
        return true;
    }
    const held = bindingOf(prev);
    const incoming = bindingOf(next);
    if (!held || !incoming || held.component !== incoming.component)
      return prev === next;
    if (deliveredAddress === undefined)
      return held.address === incoming.address;
    if (incoming.address !== deliveredAddress) {
      deliveredAddress = incoming.address;
      for (const deliver of sites)
        deliver(incoming.address);
    }
    return true;
  };
  const cached = createMemo2((prev) => {
    const next = source();
    if (!next || typeof next.then !== "function")
      return resolveBinding(next, prev);
    return {
      [FLIGHT]: next
    };
  }, {
    lazy: true,
    equals: sameInstance
  });
  return (props) => {
    if (sharedConfig.hydrating) {
      try {
        untrack(cached);
      } catch {}
    }
    let latest = 0;
    const value = createMemo2((prev) => {
      const c = cached();
      if (!c || !c[FLIGHT])
        return resolveBinding(c, prev);
      const next = c[FLIGHT];
      const token = ++latest;
      return {
        then: (onFulfilled, onRejected) => next.then((resolved) => {
          const landed = token === latest ? resolveBinding(resolved, prev) : resolved;
          return onFulfilled ? onFulfilled(landed) : landed;
        }, onRejected)
      };
    }, {
      equals: sameInstance
    });
    return createMemo2(() => {
      const component = value();
      switch (typeof component) {
        case "function": {
          const binding = bindingOf(component);
          if (binding) {
            const [address, setAddress] = createSignal2(deliveredAddress ??= binding.address, {
              ownedWrite: true
            });
            sites.add(setAddress);
            onCleanup(() => sites.delete(setAddress));
            return untrack(() => binding.component(props, address));
          }
          return untrack(() => component(props));
        }
        case "string":
          return tagArm ? tagArm(component, props) : undefined;
      }
    });
  };
}
function staticDynamic(component, tagArm) {
  if (typeof component === "function") {
    const binding = bindingOf(component);
    if (binding) {
      const address = () => binding.address;
      return (props) => untrack(() => binding.component(props, address));
    }
    return (props) => untrack(() => component(props));
  }
  if (typeof component === "string" && tagArm)
    return (props) => tagArm(component, props);
  return () => {
    return;
  };
}
var narrowedError = (name) => {
  throw `Stale read from <${name}>.`;
};
function For(props) {
  const options = "fallback" in props ? {
    keyed: props.keyed,
    fallback: () => props.fallback
  } : {
    keyed: props.keyed
  };
  const owner = getOwner();
  let mapped;
  const create = () => runWithOwner(owner, () => mapArray(() => props.each, props.children, options));
  if (sharedConfig.hydrating)
    mapped = create();
  const list = () => (mapped ?? (mapped = create()))();
  return list;
}
function Show(props) {
  const keyed = props.keyed;
  const conditionValue = createMemo(() => props.when, undefined);
  const condition = keyed ? conditionValue : createMemo(conditionValue, {
    equals: (a, b) => !a === !b,
    sync: true
  });
  let shown;
  return createMemo(() => {
    const c = condition(), run = shown = {};
    if (c) {
      const child = props.children;
      const fn = typeof child === "function" && child.length > 0;
      return fn ? keyed ? untrack(() => child(c), IS_DEV) : untrack(() => child(() => {
        verdict && shown === run || condition() || narrowedError("Show");
        return conditionValue();
      }), IS_DEV) : child;
    }
    return props.fallback;
  }, {
    sync: true
  });
}
function Switch(props) {
  const chs = children(() => props.children);
  const switchFunc = createMemo(() => {
    const mps = chs.toArray();
    let func = () => {
      return;
    };
    for (let i = 0;i < mps.length; i++) {
      const index = i;
      const mp = mps[i];
      if (mp == null)
        continue;
      const prevFunc = func;
      const conditionValue = createMemo(() => prevFunc() ? undefined : mp.when, undefined);
      const condition = mp.keyed ? conditionValue : createMemo(conditionValue, {
        equals: (a, b) => !a === !b,
        sync: true
      });
      func = () => {
        const prev = prevFunc();
        if (prev)
          return prev;
        const c = condition();
        return c ? [index, c, conditionValue, mp] : undefined;
      };
    }
    return func;
  }, {
    sync: true
  });
  let shown;
  return createMemo(() => {
    const sel = shown = switchFunc()();
    if (!sel)
      return props.fallback;
    const [index, value, conditionValue, mp] = sel;
    const child = mp.children;
    const fn = typeof child === "function" && child.length > 0;
    return fn ? mp.keyed ? untrack(() => child(value), IS_DEV) : untrack(() => child(() => {
      verdict && shown === sel || untrack(switchFunc)()?.[0] === index || narrowedError("Match");
      return conditionValue();
    }), IS_DEV) : child;
  }, {
    sync: true
  });
}
function Match(props) {
  return props;
}
// node_modules/solid-js/dist/internal.js
var heldRead2 = heldRead;
var dynamicCore2 = dynamicCore;
var sharedConfig2 = sharedConfig;

// node_modules/@solidjs/web/dist/web.js
var DOMWithState = {
  INPUT: {
    value: 1,
    defaultValue: 2,
    checked: 1,
    defaultChecked: 2
  },
  SELECT: {
    value: 1
  },
  OPTION: {
    value: 1,
    selected: 1,
    defaultSelected: 2
  },
  TEXTAREA: {
    value: 1,
    defaultValue: 2
  },
  VIDEO: {
    muted: 1,
    defaultMuted: 2
  },
  AUDIO: {
    muted: 1,
    defaultMuted: 2
  }
};
var ChildProperties = /* @__PURE__ */ new Set(["innerHTML", "textContent", "innerText", "children"]);
var $$SLOT = /* @__PURE__ */ Symbol("slot");
var $$INDEX = /* @__PURE__ */ Symbol("index");
var $$HOST = /* @__PURE__ */ Symbol("host");
var DelegatedEvents = /* @__PURE__ */ new Set(["beforeinput", "click", "dblclick", "contextmenu", "focusin", "focusout", "input", "keydown", "keyup", "mousedown", "mousemove", "mouseout", "mouseover", "mouseup", "pointerdown", "pointermove", "pointerout", "pointerover", "pointerup", "touchend", "touchmove", "touchstart"]);
var SVGElements = /* @__PURE__ */ new Set([
  "altGlyph",
  "altGlyphDef",
  "altGlyphItem",
  "animate",
  "animateColor",
  "animateMotion",
  "animateTransform",
  "circle",
  "clipPath",
  "color-profile",
  "cursor",
  "defs",
  "desc",
  "ellipse",
  "feBlend",
  "feColorMatrix",
  "feComponentTransfer",
  "feComposite",
  "feConvolveMatrix",
  "feDiffuseLighting",
  "feDisplacementMap",
  "feDistantLight",
  "feDropShadow",
  "feFlood",
  "feFuncA",
  "feFuncB",
  "feFuncG",
  "feFuncR",
  "feGaussianBlur",
  "feImage",
  "feMerge",
  "feMergeNode",
  "feMorphology",
  "feOffset",
  "fePointLight",
  "feSpecularLighting",
  "feSpotLight",
  "feTile",
  "feTurbulence",
  "filter",
  "font",
  "font-face",
  "font-face-format",
  "font-face-name",
  "font-face-src",
  "font-face-uri",
  "foreignObject",
  "g",
  "glyph",
  "glyphRef",
  "hkern",
  "image",
  "line",
  "linearGradient",
  "marker",
  "mask",
  "metadata",
  "missing-glyph",
  "mpath",
  "path",
  "pattern",
  "polygon",
  "polyline",
  "radialGradient",
  "rect",
  "set",
  "stop",
  "svg",
  "switch",
  "symbol",
  "text",
  "textPath",
  "tref",
  "tspan",
  "use",
  "view",
  "vkern"
]);
var MathMLElements = /* @__PURE__ */ new Set(["annotation", "annotation-xml", "maction", "math", "menclose", "merror", "mfenced", "mfrac", "mi", "mmultiscripts", "mn", "mo", "mover", "mpadded", "mphantom", "mprescripts", "mroot", "mrow", "ms", "mspace", "msqrt", "mstyle", "msub", "msubsup", "msup", "mtable", "mtd", "mtext", "mtr", "munder", "munderover", "semantics"]);
var Namespaces = {
  svg: "http://www.w3.org/2000/svg",
  mathml: "http://www.w3.org/1998/Math/MathML",
  xlink: "http://www.w3.org/1999/xlink",
  xml: "http://www.w3.org/XML/1998/namespace"
};
var transparentOptions = {
  transparent: true,
  sync: true
};
var syncOptions = {
  sync: true
};
function effect2(fn, effectFn, options) {
  const nodeOptions = options ? {
    sync: true,
    ...options,
    transparent: !options.scope
  } : transparentOptions;
  createRenderEffect2(fn, effectFn, nodeOptions);
}
function memo(fn) {
  return getOwner() ? createMemo2(() => fn(), syncOptions) : fn;
}
function reconcileArrays(parentNode, a, b, marker) {
  let bLength = b.length, aEnd = a.length, bEnd = bLength, aStart = 0, bStart = 0, stamped, after, index, anchor;
  while (aStart < aEnd && a[aStart] === b[bStart]) {
    aStart++;
    bStart++;
  }
  if (aStart === aEnd && bStart === bEnd)
    return;
  const mv = parentNode.moveBefore && parentNode.isConnected;
  const slot = marker || parentNode;
  const insert = (n, ref) => {
    mv && n.isConnected ? parentNode.moveBefore(n, ref) : parentNode.insertBefore(n, ref);
    if (marker || n[$$SLOT])
      n[$$SLOT] = slot;
  };
  if (!aEnd) {
    for (const n of b)
      insert(n, marker);
    return;
  }
  const isLive = (n) => n && n.parentNode === parentNode && (!(n = n[$$SLOT]) || n === slot);
  const ref = (k) => {
    while (k < bLength && !isLive(b[k]))
      k++;
    return b[k] || (after && after.parentNode !== parentNode ? marker || null : after);
  };
  after = isLive(anchor = a[aEnd - 1]) ? anchor.nextSibling : marker || null;
  while (aStart < aEnd || bStart < bEnd) {
    if (a[aStart] === b[bStart]) {
      aStart++;
      bStart++;
      continue;
    }
    while (aEnd > aStart && bEnd > bStart && a[aEnd - 1] === b[bEnd - 1]) {
      aEnd--;
      bEnd--;
    }
    if (aEnd === aStart) {
      anchor = ref(bEnd);
      while (bStart < bEnd)
        insert(b[bStart++], anchor);
    } else if (!isLive(anchor = a[aStart]))
      aStart++;
    else if (b[bStart] === a[aEnd - 1] && (anchor === b[bEnd - 1] || !stamped && anchor === b[bStart + 1] && a[aStart + 1] === b[bStart + 2])) {
      do {
        insert(a[--aEnd], anchor);
        bStart++;
      } while (aStart < aEnd - 1 && bStart < bEnd && anchor === b[bEnd - 1] && b[bStart] === a[aEnd - 1]);
    } else if (bStart < bEnd && anchor === b[bEnd - 1] && a[aStart + 1] !== b[bEnd - 2] && isLive(b[bStart]) && isLive(a[aEnd - 1])) {
      insert(anchor, ref(bEnd));
      aStart++;
      bEnd--;
    } else {
      if (!stamped) {
        stamped = 1;
        for (index = bStart;index < bEnd; )
          b[index][$$INDEX] = index++;
      }
      if ((index = anchor[$$INDEX]) >= 0 && b[index] === anchor) {
        if (bStart < index && index < bEnd) {
          let i = aStart, sequence = 1;
          while (++i < aEnd && i < bEnd && a[i] === b[index + sequence])
            sequence++;
          if (sequence > index - bStart) {
            while (bStart < index)
              insert(b[bStart++], anchor);
          } else {
            const newNode = b[bStart++];
            aStart++;
            mv ? insert(newNode, anchor) : parentNode.replaceChild(newNode, anchor);
            if (marker || newNode[$$SLOT])
              newNode[$$SLOT] = slot;
          }
        } else
          aStart++;
      } else {
        anchor.remove();
        aStart++;
      }
    }
  }
}
var HEAD_ELIGIBLE_TAGS = new Set(["title", "meta", "link", "style", "script", "base"]);
var RESOURCE_LINK_RELS = new Set(["preload", "modulepreload", "prefetch", "preconnect", "dns-prefetch", "stylesheet"]);
var STYLESHEET_FETCH_META = new Set(["crossorigin", "integrity", "referrerpolicy", "fetchpriority"]);
var SERVER_FUNCTION_METADATA = Symbol.for("solid.ServerFunctionMetadata");
var SERVER_FUNCTION_RPC = Symbol.for("solid.ServerFunctionRPC");
var assetGates = new WeakMap;
var EVENT_KEY = "_$$";
var $$EVENT_OWNER = "_$SOLID_EVENT_OWNER";
var $$EVENT_TUPLE = Symbol();
var hasOwn2 = Object.prototype.hasOwnProperty;
var INNER_OWNED = {};
var delegatedEvents = new Set;
var delegatedContainers = new Map;
function render(code, element, init, options = {}) {
  let disposer;
  registerDelegatedRoot(element);
  try {
    createRoot2((dispose) => {
      disposer = dispose;
      if (options.onError)
        getOwner()[ROOT_ERROR_HOOK] = options.onError;
      const tree = code();
      if (element === document)
        effect2(() => flatten(tree), () => {});
      else
        insert(element, () => tree, element.firstChild ? null : undefined, init, {
          ...options.insertOptions,
          schedule: true
        });
    }, {
      id: options.renderId
    });
    flush();
  } catch (err) {
    if (disposer)
      disposer();
    unregisterDelegatedRoot(element);
    throw err;
  } finally {}
  return () => {
    disposer();
    unregisterDelegatedRoot(element);
    element.textContent = "";
  };
}
var policy;
function create(html, bypassGuard, flag) {
  const t = document.createElement("template");
  t.innerHTML = policy ? policy.createHTML(html) : html;
  const node = t.content.firstChild;
  return flag === 2 ? node.firstChild : node;
}
function template(html, flag) {
  let node;
  const fn = (bypassGuard) => (node || (node = create(html, bypassGuard, flag)), flag === 1 ? document.importNode(node, true) : node.cloneNode(true));
  return fn;
}
function delegateEvents(eventNames) {
  for (const name of eventNames) {
    if (!delegatedEvents.has(name)) {
      delegatedEvents.add(name);
      delegatedContainers.forEach((state, container) => attachDelegatedEvent(name, container, state));
    }
  }
}
function registerDelegatedRoot(root) {
  registerDelegatedContainer(root, root);
}
function unregisterDelegatedRoot(root) {
  unregisterDelegatedContainer(root, root);
}
function registerDelegatedContainer(container, owner = container) {
  if (!container || !owner)
    return;
  let state = delegatedContainers.get(container);
  if (!state)
    delegatedContainers.set(container, state = {
      owners: new Map,
      handlers: new Map
    });
  state.owners.set(owner, (state.owners.get(owner) || 0) + 1);
  delegatedEvents.forEach((name) => attachDelegatedEvent(name, container, state));
}
function unregisterDelegatedContainer(container, owner = container) {
  const state = delegatedContainers.get(container);
  if (!state)
    return;
  const count = state.owners.get(owner);
  if (count > 1)
    state.owners.set(owner, count - 1);
  else
    state.owners.delete(owner);
  if (state.owners.size)
    return;
  state.handlers.forEach((handler, name) => {
    container.removeEventListener(name, resetDelegatedEvent, true);
    container.removeEventListener(name, handler);
  });
  delegatedContainers.delete(container);
}
function resetDelegatedEvent(e) {
  delete e[$$EVENT_OWNER];
}
function attachDelegatedEvent(name, container, state) {
  if (state.handlers.has(name))
    return;
  const handler = (e) => eventHandler(e, container, state);
  state.handlers.set(name, handler);
  container.addEventListener(name, resetDelegatedEvent, true);
  container.addEventListener(name, handler);
}
function getDelegatedRoot(node) {
  while (node) {
    if (delegatedContainers.get(node)?.owners.has(node))
      return node;
    node = parentOf(node);
  }
}
var parentOf = (node) => node._$host || node.parentNode || node.host;
function findOwner(node, state) {
  let distance = 0;
  while (node) {
    if (state.owners.has(node))
      return {
        owner: node,
        distance
      };
    distance++;
    node = parentOf(node);
  }
}
function setProperty(node, name, value) {
  if (isHydrating2(node))
    return;
  const nodeName = node.nodeName;
  if (name === "value" && nodeName === "SELECT")
    writeSelectValue(node, value);
  else if ((name === "value" || name === "defaultValue") && (nodeName === "INPUT" || nodeName === "TEXTAREA")) {
    if (value == null && /^(checkbox|radio)$/.test(node.type))
      node.removeAttribute("value");
    else
      node[name] = value ?? "";
  } else
    node[name] = value;
  reclaimAttribute(node, name);
}
var claimHandlers = null;
var claimAttributeSets = [];
var CLAIM_SEAM = Symbol.for("solid.element-claims");
function runClaimHandlers(handlers, node) {
  for (let i = 0;i < handlers.length; i++)
    handlers[i](node);
}
function reclaimAttribute(node, name) {
  if (claimHandlers !== null && node._$claimed && claimAttributeSets.some((set) => set.includes(name.slice(name.indexOf(":") + 1))))
    runClaimHandlers(claimHandlers, node);
}
function claimElement(node, owner) {
  if (claimHandlers !== null && !node._$claimed) {
    node._$claimed = true;
    if (owner === undefined)
      runClaimHandlers(claimHandlers, node);
    else
      runWithOwner(owner, () => runClaimHandlers(claimHandlers, node));
  }
  return node;
}
function setAttribute(node, name, value) {
  if (isHydrating2(node))
    return;
  const selectMultiple = name === "multiple" && node.localName === "select";
  if (value == null || value === false)
    node.removeAttribute(name);
  else {
    node.setAttribute(name, value === true ? "" : value);
    if (selectMultiple && !node._$multiple) {
      const options = node.options;
      for (let i = 0;i < options.length; i++) {
        if (options[i].defaultSelected)
          options[i].selected = true;
      }
    }
  }
  if (selectMultiple)
    node._$multiple = true;
  reclaimAttribute(node, name);
}
function setAttributeNS(node, namespace, name, value) {
  if (isHydrating2(node))
    return;
  if (value == null || value === false)
    node.removeAttributeNS(namespace, name.indexOf(":") > -1 ? name.split(":").pop() : name);
  else
    node.setAttributeNS(namespace, name, value === true ? "" : value);
  reclaimAttribute(node, name);
}
function className(node, value, prev) {
  if (typeof value === "number")
    value = "" + value;
  if (typeof prev === "number")
    prev = "" + prev;
  if (isHydrating2(node)) {
    node._$classes = value && typeof value === "object" ? classListToObject(value) : undefined;
    return;
  }
  if (value == null || value === false) {
    if (prev || node._$classes) {
      node.removeAttribute("class");
      node._$classes = undefined;
    }
    return;
  }
  if (typeof value === "string") {
    if (node._$classes)
      node._$classes = undefined;
    value !== prev && node.setAttribute("class", value);
    return;
  }
  let applied;
  if (typeof prev === "string") {
    applied = {};
    node.removeAttribute("class");
  } else
    applied = node._$classes || classListToObject(prev || {});
  value = classListToObject(value);
  const classKeys = Object.keys(value);
  const prevKeys = Object.keys(applied);
  let i, len;
  for (i = 0, len = prevKeys.length;i < len; i++) {
    const key = prevKeys[i];
    if (!key || key === "undefined" || value[key])
      continue;
    node.classList.remove(key);
  }
  for (i = 0, len = classKeys.length;i < len; i++) {
    const key = classKeys[i], classValue = !!value[key];
    if (!key || key === "undefined" || applied[key] === classValue || !classValue)
      continue;
    node.classList.add(key);
  }
  node._$classes = value;
}
function addEvent(node, name, handler, delegate) {
  if (delegate) {
    const key = EVENT_KEY + name;
    let data;
    if (Array.isArray(handler)) {
      data = handler[1];
      node[key] = handler[0];
    } else
      node[key] = handler;
    node[`${key}Data`] = data;
    return;
  }
  if (Array.isArray(handler)) {
    const handlerFn = handler[0];
    const listener = (e) => handlerFn.call(node, handler[1], e);
    listener[$$EVENT_TUPLE] = handler;
    node.addEventListener(name, listener);
    return listener;
  }
  node.addEventListener(name, handler, typeof handler !== "function" && handler);
  return handler;
}
function style(node, value, prev) {
  if (isHydrating2(node))
    return;
  if (!value) {
    if (prev || node._$styles) {
      setAttribute(node, "style");
      node._$styles = undefined;
    }
    return;
  }
  const nodeStyle = node.style;
  if (typeof value === "string") {
    node._$styles = undefined;
    return nodeStyle.cssText = value;
  }
  if (typeof prev === "string") {
    nodeStyle.cssText = "";
    prev = undefined;
  }
  let applied = node._$styles;
  if (!applied) {
    applied = node._$styles = prev ? {
      ...prev
    } : {};
  }
  let v, s;
  for (s in applied) {
    if (!hasOwn2.call(value, s) || value[s] == null) {
      nodeStyle.removeProperty(s);
      delete applied[s];
    }
  }
  for (s in value) {
    if (!hasOwn2.call(value, s))
      continue;
    v = value[s];
    if (v != null && v !== applied[s]) {
      nodeStyle.setProperty(s, v);
      applied[s] = v;
    }
  }
}
function readShallow(value) {
  if (value === null || typeof value !== "object")
    return value;
  if (Array.isArray(value))
    return value.map(readShallow);
  if (value[$PROXY] !== value)
    return value;
  const keys = Reflect.ownKeys(value);
  const out = {};
  for (let i = 0;i < keys.length; i++) {
    const k = keys[i];
    if (typeof k === "string")
      out[k] = value[k];
  }
  return out;
}
function spread(node, props, skipChildren, skip, name, loc) {
  const prevProps = {};
  const owner = claimHandlers !== null && (node.localName === "a" || node.localName === "form") ? getOwner() : undefined;
  let held = 0;
  const apply = (newProps) => {
    const r = newProps.ref;
    if (r !== prevProps.ref && (typeof r === "function" || Array.isArray(r)))
      ref(() => r, node);
    spreadHeld = held;
    assign(node, newProps, true, prevProps, true);
    spreadHeld = 0;
    if (owner !== undefined)
      claimElement(node, owner);
  };
  const read = (fn) => () => {
    const p = fn();
    held = heldRead2();
    return p;
  };
  if (Array.isArray(props)) {
    effect2(read(() => collectSources({}, props, undefined, skip)), apply);
    if (!skipChildren && !(skip !== undefined && skip("children")))
      insert(node, () => {
        for (let i = props.length - 1;i >= 0; i--) {
          const s = resolveSource(props[i]);
          if (s && entryHas(s, "children"))
            return entryGet(s, "children");
        }
      });
    return prevProps;
  }
  const collect = () => {
    const source = resolveSource(props);
    const newProps = {};
    const table = resolvedTable(source);
    if (table !== undefined)
      return collectTable2(newProps, table, skip);
    if (source) {
      const view = viewOf(source);
      if (view instanceof OmitView)
        collectProps(newProps, view, SOURCE_OMIT, skip);
      else if (view !== undefined)
        collectSources(newProps, view.sources, view.kinds, skip);
      else
        collectProps(newProps, source, $PROXY in source ? SOURCE_PROXY : SOURCE_PLAIN, skip);
    }
    return newProps;
  };
  effect2(read(collect), apply);
  if (!skipChildren && !(skip !== undefined && skip("children"))) {
    if (typeof props !== "function" && props != null && hasStaticKeys(props)) {
      const desc = Object.getOwnPropertyDescriptor(props, "children");
      if (desc !== undefined) {
        if (desc.get === undefined)
          insert(node, desc.value);
        else
          insert(node, () => props.children);
      }
    } else
      insert(node, () => {
        const source = resolveSource(props);
        return source && entryHas(source, "children") ? entryGet(source, "children") : undefined;
      });
  }
  return prevProps;
}
function collectTable2(out, table, skip) {
  for (const [prop, leaf] of table) {
    if (typeof prop !== "string" || prop === "children")
      continue;
    if (skip !== undefined && skip(prop))
      continue;
    const v = leaf[prop];
    out[prop] = prop === "style" || prop === "class" ? readShallow(v) : v;
  }
  return out;
}
function resolveSource(s) {
  return typeof s === "function" ? s() : s;
}
function entryHas(s, key) {
  const view = viewOf(s);
  return view instanceof OmitView ? sourceHas(view, SOURCE_OMIT, key) : (key in s);
}
function entryGet(s, key) {
  const view = viewOf(s);
  return view instanceof OmitView ? sourceGet(view, SOURCE_OMIT, key) : s[key];
}
function collectSources(out, sources, kinds, skip) {
  const resolved = [];
  const resolvedKinds = [];
  for (let i = 0;i < sources.length; i++)
    pushEntry(resolved, resolvedKinds, sources[i], kinds !== undefined ? kinds[i] : SOURCE_MEMO);
  for (let i = 0;i < resolved.length; i++)
    collectProps(out, resolved[i], resolvedKinds[i], skip, resolved, resolvedKinds, i + 1);
  return out;
}
function pushEntry(resolved, kinds, s, kind) {
  if (kind !== SOURCE_MEMO) {
    resolved.push(s);
    kinds.push(kind);
    return;
  }
  s = resolveSource(s);
  if (!s)
    return;
  const view = viewOf(s);
  if (view instanceof OmitView) {
    resolved.push(view);
    kinds.push(SOURCE_OMIT);
  } else if (view !== undefined) {
    const { sources: f, kinds: k } = view;
    for (let j = 0;j < f.length; j++)
      pushEntry(resolved, kinds, f[j], k[j]);
  } else {
    resolved.push(s);
    kinds.push($PROXY in s ? SOURCE_PROXY : SOURCE_PLAIN);
  }
}
function collectProps(out, s, kind, skip, later, laterKinds, from) {
  const keys = sourceKeys(s, kind);
  outer:
    for (let i = 0;i < keys.length; i++) {
      const prop = keys[i];
      if (typeof prop !== "string" || prop === "children")
        continue;
      if (skip !== undefined && skip(prop))
        continue;
      if (later !== undefined) {
        for (let j = from;j < later.length; j++)
          if (sourceHas(later[j], laterKinds[j], prop))
            continue outer;
      }
      const v = sourceGet(s, kind, prop);
      out[prop] = prop === "style" || prop === "class" ? readShallow(v) : v;
    }
}
function applyRef(r, element) {
  Array.isArray(r) ? r.flat(Infinity).forEach((f) => f && f(element)) : r(element);
}
function ref(fn, element) {
  const resolved = untrack(fn);
  runRefCallback(() => applyRef(resolved, element));
}
function scope(fn) {
  fn.$s = true;
  return fn;
}
var SCOPE_OPTIONS = {
  scope: true
};
var hydrationRt = null;
var selectInsert = null;
var hostRt = null;
function installHostTagging() {
  hostRt = tagHost;
}
function insert(parent, accessor, marker, current, options) {
  const multi = marker !== undefined;
  if (multi && !current)
    current = [];
  if (hydrationRt !== null)
    current = hydrationRt.claimInitial(parent, multi, current);
  if (typeof accessor !== "function") {
    accessor = normalize(accessor, current, multi, true);
    if (typeof accessor !== "function") {
      insertExpression(parent, accessor, current, marker);
      hostRt !== null && options && options.host && hostRt(accessor, options.host);
      return;
    }
  }
  if (multi && current.length === 0) {
    const placeholder = document.createTextNode("");
    parent.insertBefore(placeholder, marker);
    current = [placeholder];
  }
  let ran = false;
  effect2(() => {
    if (hydrationRt !== null)
      current = hydrationRt.reclaimRegion(current, parent, marker);
    const value = normalize(accessor(), current, multi, true);
    const again = ran;
    ran = true;
    if (typeof value !== "function")
      return value;
    const innerOptions = again && !(options && options.schedule) ? {
      ...options,
      schedule: true
    } : options;
    effect2(() => (hydrationRt !== null && (current = hydrationRt.reclaimRegion(current, parent, marker)), normalize(value, current, multi)), (inner) => {
      current = insertExpression(parent, inner, current, marker);
      hostRt !== null && options && options.host && hostRt(current, options.host);
    }, innerOptions);
    return INNER_OWNED;
  }, (value) => {
    if (value === INNER_OWNED)
      return;
    current = insertExpression(parent, value, current, marker);
    hostRt !== null && options && options.host && hostRt(current, options.host);
  }, accessor.$s ? options ? {
    ...options,
    scope: true
  } : SCOPE_OPTIONS : options);
}
function assign(node, props, skipChildren, prevProps = {}, skipRef = false) {
  const nodeName = node.nodeName;
  props || (props = {});
  for (const prop in prevProps) {
    if (!(prop in props)) {
      if (prop === "children")
        continue;
      prevProps[prop] = assignProp(node, prop, null, prevProps[prop], skipRef, nodeName);
    }
  }
  for (const prop in props) {
    if (prop === "children") {
      if (!skipChildren)
        insertExpression(node, normalize(props.children, undefined, false));
      continue;
    }
    prevProps[prop] = assignProp(node, prop, props[prop], prevProps[prop], skipRef, nodeName);
  }
}
var assetRegistry = new Map;
var headMountedResources = new Set;
function getNextElement(template) {
  let key = sharedConfig2.hydrating && getHydrationKey(), node = isHydrating2() && sharedConfig2.registry.get(key);
  if (!node) {
    if (!template) {
      throw new Error(`Hydration Mismatch. Unable to find DOM nodes for hydration key: ${key}`);
    }
    return template(true);
  }
  if (sharedConfig2.completed)
    sharedConfig2.completed.add(node);
  sharedConfig2.registry.delete(key);
  return node;
}
function getNextMarker(start) {
  let end = start, count = 0, current = [];
  if (isHydrating2(start)) {
    while (end) {
      if (end.nodeType === 8) {
        const v = end.nodeValue;
        if (v === "$")
          count++;
        else if (v === "/") {
          if (count === 0)
            return [end, current];
          count--;
        }
      }
      current.push(end);
      end = end.nextSibling;
    }
  }
  return [end, current];
}
function runHydrationEvents() {
  if (sharedConfig2.events && !sharedConfig2.events.queued) {
    queueMicrotask(() => {
      const {
        completed,
        events
      } = sharedConfig2;
      if (!events)
        return;
      events.queued = false;
      while (events.length) {
        const [el, e, origin] = events[0];
        if (!completed.has(el))
          return;
        events.shift();
        const target = origin || e.target;
        const replay = (container, state) => (Object.defineProperty(e, "target", {
          configurable: true,
          value: target
        }), eventHandler(e, container, state));
        let matchContainer, matchState, matchDistance, matches;
        for (const [container, state] of delegatedContainers) {
          if (!state.handlers.has(e.type))
            continue;
          const entry = findOwner(target, state);
          if (!entry)
            continue;
          if (matchContainer) {
            if (!matches)
              matches = [{
                container: matchContainer,
                state: matchState,
                distance: matchDistance
              }];
            matches.push({
              container,
              state,
              distance: entry.distance
            });
          } else {
            matchContainer = container;
            matchState = state;
            matchDistance = entry.distance;
          }
        }
        if (matches) {
          matches.sort((a, b) => a.distance - b.distance);
          for (let i = 0;i < matches.length; i++)
            replay(matches[i].container, matches[i].state);
        } else if (matchContainer)
          replay(matchContainer, matchState);
        delete e.target;
        flush();
      }
      if (sharedConfig2.done) {
        sharedConfig2.events = _$HY.events = null;
        sharedConfig2.completed = _$HY.completed = null;
      }
    });
    sharedConfig2.events.queued = true;
  }
}
function isHydrating2(node) {
  if (!sharedConfig2.hydrating)
    return false;
  if (sharedConfig2.isClaiming && !sharedConfig2.isClaiming())
    return false;
  if (!node || node.isConnected)
    return true;
  return serverComponentClaims !== null && serverComponentClaims.claimed(node);
}
var serverComponentClaims = null;
function classListToObject(classList) {
  if (Array.isArray(classList)) {
    const result = {};
    flattenClassList(classList, result);
    classList = result;
  }
  if (classList && typeof classList === "object") {
    const result = {}, keys = Object.keys(classList);
    for (let i = 0, len = keys.length;i < len; i++) {
      const key = keys[i];
      if (!classList[key])
        continue;
      const classNames = key.trim().split(/\s+/);
      for (let j = 0, nameLen = classNames.length;j < nameLen; j++)
        classNames[j] && (result[classNames[j]] = true);
    }
    return result;
  }
  return classList;
}
function flattenClassList(list, result) {
  for (let i = 0, len = list.length;i < len; i++) {
    const item = list[i];
    if (Array.isArray(item))
      flattenClassList(item, result);
    else if (typeof item === "object" && item != null)
      Object.assign(result, item);
    else if (typeof item !== "boolean" && (item || item === 0))
      result[item] = true;
  }
}
var spreadHeld = 0;
function assignProp(node, prop, value, prev, skipRef, nodeName) {
  if (prop === "style")
    return style(node, value, prev), value;
  if (prop === "class")
    return className(node, value, prev), value;
  if (value === prev && (spreadHeld || DOMWithState[nodeName]?.[prop] !== 1))
    return prev;
  if (prop === "ref") {
    if (!skipRef && value)
      ref(() => value, node);
    return value;
  }
  let c;
  const hasNamespace = prop.indexOf(":") > -1;
  if (!hasNamespace && prop.startsWith("on") && (c = prop.charCodeAt(2)) > 64 && c < 91) {
    const name = prop.slice(2).toLowerCase();
    const delegate = DelegatedEvents.has(name);
    if (!delegate && prev) {
      if (Array.isArray(value) && typeof prev === "function" && prev[$$EVENT_TUPLE] === value)
        return prev;
      node.removeEventListener(name, prev, typeof prev !== "function" && prev);
    }
    if (delegate || value) {
      const attached = addEvent(node, name, value, delegate);
      delegate && delegateEvents([name]);
      if (!delegate)
        return attached;
    }
  } else if (hasNamespace && prop.slice(0, 5) === "prop:" || ChildProperties.has(prop) || DOMWithState[nodeName]?.[prop]) {
    if (hasNamespace)
      prop = prop.slice(5);
    else if (isHydrating2(node))
      return value;
    if (prop === "value" && nodeName === "SELECT")
      writeSelectValue(node, value);
    else if ((prop === "value" || prop === "defaultValue") && (nodeName === "INPUT" || nodeName === "TEXTAREA")) {
      if (value == null && /^(checkbox|radio)$/.test(node.type))
        node.removeAttribute("value");
      else
        node[prop] = value ?? "";
    } else
      node[prop] = value;
    reclaimAttribute(node, prop);
  } else {
    const ns = hasNamespace && Namespaces[prop.split(":")[0]];
    if (ns)
      setAttributeNS(node, ns, prop, value);
    else
      setAttribute(node, prop, value);
  }
  return value;
}
function eventHandler(e, container, state) {
  if (hydrationRt !== null && hydrationRt.dedupEvent(e))
    return;
  const prev = e[$$EVENT_OWNER];
  let resumeNode;
  if (prev) {
    if (prev === true || prev === container || !container.contains(prev))
      return;
    resumeNode = prev;
  }
  const owner = state.owners.size === 1 && state.owners.has(container) ? container : findOwner(e.target, state)?.owner;
  if (!owner)
    return;
  if (owner === resumeNode)
    return;
  e[$$EVENT_OWNER] = owner;
  let node = resumeNode || e.target;
  const key = EVENT_KEY + e.type;
  const define = (name, value) => Object.defineProperty(e, name, {
    configurable: true,
    value
  });
  const handleNode = () => {
    const handler = node[key];
    if (handler && !node.disabled) {
      define("currentTarget", node);
      const data = node[`${key}Data`];
      data !== undefined ? handler.call(node, data, e) : typeof handler === "function" ? handler.call(node, e) : handler.handleEvent(e);
      if (e.cancelBubble)
        return;
    }
    node.host && typeof node.host !== "string" && !node.host._$host && node.contains(e.target) && define("target", node.host);
    return true;
  };
  const atOwner = () => node === owner || node.parentNode === owner;
  const walkUpTree = () => {
    while (node && handleNode() && !atOwner())
      node = parentOf(node);
  };
  if (resumeNode) {
    if (resumeNode === e.target)
      node = parentOf(resumeNode);
    if (node && node !== owner)
      walkUpTree();
  } else if (e.composedPath) {
    const path = e.composedPath();
    if (path.length) {
      define("target", path[0]);
      for (let i = 0;i < path.length; i++) {
        node = path[i];
        if (!handleNode())
          break;
        if (node._$host) {
          node = node._$host;
          walkUpTree();
          break;
        }
        if (atOwner())
          break;
      }
    } else
      walkUpTree();
  } else
    walkUpTree();
  delete e.target;
  delete e.currentTarget;
}
function insertExpression(parent, value, current, marker) {
  if (hydrationRt !== null && isHydrating2(parent)) {
    if (value && value !== current) {
      const arr = Array.isArray(value);
      for (const n of arr ? value : [value]) {
        if (n && n.nodeType) {
          if (!isHydrating2(n))
            return current;
        } else if (arr && (typeof n === "string" || typeof n === "number")) {
          return current;
        }
      }
    }
    return value;
  }
  if (value === current)
    return value;
  if (hydrationRt !== null && sharedConfig2.hydrating && value && value.length !== 0) {
    const tracked = [].concat(current ?? []);
    if ([].concat(value).every((n) => (n === tracked[0] && tracked.shift(), n?.parentNode === parent)) && !tracked.length)
      return value;
  }
  const t = typeof value;
  if (t === "string" || t === "number") {
    const tc = typeof current;
    if (tc === "string" || tc === "number") {
      parent.firstChild.data = value;
    } else {
      if (ownsAllChildren(parent, current))
        parent.textContent = value;
      else {
        removeOwnedChildren(parent, current);
        parent.insertBefore(document.createTextNode(value), parent.firstChild);
      }
    }
  } else if (value === undefined) {
    cleanChildren(parent, current, marker);
  } else if (value.nodeType) {
    if (Array.isArray(current)) {
      cleanChildren(parent, current, marker ?? null, value);
    } else if (current != null && current.nodeType) {
      current.parentNode === parent ? parent.replaceChild(value, current) : parent.appendChild(value);
    } else if (current != null && parent.firstChild) {
      parent.replaceChild(value, parent.firstChild);
    } else {
      parent.appendChild(value);
    }
    if (marker || value[$$SLOT])
      value[$$SLOT] = marker || parent;
  } else if (Array.isArray(value)) {
    const currentArray = Array.isArray(current);
    for (let i = 0, len = value.length;i < len; i++) {
      const item = value[i], t = typeof item;
      if (t === "string" || t === "number") {
        const prev = currentArray ? current[i] : undefined;
        if (prev && prev.nodeType === 3) {
          const last = prev._$d;
          if (last !== item && (last !== undefined || prev.data !== "" + item))
            prev.data = prev._$d = item;
          value[i] = prev;
        } else
          value[i] = document.createTextNode(item);
      }
    }
    if (value.length === 0) {
      cleanChildren(parent, current, marker);
    } else if (currentArray) {
      reconcileArrays(parent, current, value, marker);
    } else {
      if (current != null)
        cleanChildren(parent, current);
      reconcileArrays(parent, [], value);
    }
  }
  selectInsert && selectInsert(parent);
  return value;
}
function selectChange(e) {
  (e = e.currentTarget || e)._$v = null;
  e.removeEventListener("change", selectChange, true);
}
function writeSelectValue(node, value) {
  const had = node._$v && node._$v.map, has = value != null && value.map;
  if (has)
    had || node.addEventListener("change", selectChange, true);
  else
    had && node.removeEventListener("change", selectChange, true);
  const write = node._$n = (node._$n || 0) + 1;
  if (value == null) {
    node._$v = null;
    return queueMicrotask(() => node._$n === write && (node.value = value)) || (node.value = value);
  }
  node._$v = value;
  (selectInsert ||= applySelectValue)(node);
  queueMicrotask(() => selectInsert(node));
}
function applySelectValue(p) {
  p && p._$v == null && (p = p.parentNode);
  const v = p && p._$v;
  if (v == null)
    return;
  if (v.map) {
    const o = [...p.options];
    for (let i = 0;i < o.length; i++)
      o[i].selected = v.some((x) => x == o[i].value);
    v.every((x) => o.some((el) => el.value == x)) && selectChange(p);
  } else
    p.value = v, p.selectedIndex > -1 && p.value == v && (p._$v = null);
}
function normalize(value, current, multi, doNotUnwrap) {
  value = flatten(value, {
    skipNonRendered: true,
    doNotUnwrap
  });
  if (doNotUnwrap && typeof value === "function")
    return value;
  if (multi && !Array.isArray(value))
    value = [value != null ? value : ""];
  if (hydrationRt !== null && sharedConfig2.hydrating && Array.isArray(value)) {
    for (let i = 0, len = value.length;i < len; i++) {
      const item = value[i], prev = current && current[i], t = typeof item;
      if ((t === "string" || t === "number") && prev && prev.nodeType === 3 && isHydrating2(prev))
        value[i] = prev;
    }
  }
  return value;
}
function hostGetter() {
  return this[$$HOST]();
}
function tagHost(value, host) {
  if (Array.isArray(value)) {
    for (let i = 0, len = value.length;i < len; i++)
      tagHost(value[i], host);
  } else if (value && value.nodeType && value[$$HOST] !== host) {
    value[$$HOST] = host;
    Object.defineProperty(value, "_$host", {
      get: hostGetter,
      configurable: true
    });
  }
}
function ownsAllChildren(parent, current) {
  if (current == null)
    return true;
  if (Array.isArray(current)) {
    return current.length ? parent.firstChild === current[0] && parent.lastChild === current[current.length - 1] : parent.firstChild === null;
  }
  if (current === "")
    return parent.firstChild === null;
  if (current.nodeType)
    return parent.firstChild === current && parent.lastChild === current;
  const first = parent.firstChild;
  return first !== null && first.nodeType === 3 && parent.lastChild === first;
}
function removeOwnedChildren(parent, current) {
  if (Array.isArray(current)) {
    for (let i = 0;i < current.length; i++) {
      const el = current[i];
      if (el.parentNode === parent)
        el.remove();
    }
  } else if (current.nodeType) {
    if (current.parentNode === parent)
      current.remove();
  } else {
    const first = parent.firstChild;
    if (first && first.nodeType === 3)
      first.remove();
  }
}
function cleanChildren(parent, current, marker, replacement) {
  if (marker === undefined) {
    if (ownsAllChildren(parent, current))
      return parent.textContent = "";
    return removeOwnedChildren(parent, current);
  }
  if (current.length) {
    let inserted = false;
    for (let i = current.length - 1;i >= 0; i--) {
      const el = current[i];
      if (replacement !== el) {
        const tag = el[$$SLOT];
        const owns = el.parentNode === parent && (!tag || tag === (marker || parent));
        if (replacement && !inserted && !i)
          owns ? parent.replaceChild(replacement, el) : parent.insertBefore(replacement, marker);
        else if (owns)
          el.remove();
      } else
        inserted = true;
    }
  } else if (replacement)
    parent.insertBefore(replacement, marker);
  if (replacement && (marker || replacement[$$SLOT]))
    replacement[$$SLOT] = marker || parent;
}
function getHydrationKey() {
  return sharedConfig2.getNextContextId();
}
var RequestContext = Symbol();
var ENVELOPE = Symbol.for("solid.ResponseEnvelope");
var HREF = Symbol.for("solid.Href");
var SAFE_ERROR = Symbol.for("solid.SafeError");
var NULL_BODY_STATUSES = new Set([204, 205, 304]);
var isServer = false;
function Portal(props) {
  return runWithOwner(createOwner(), () => portalImpl(props));
}
var claimPortal;
function portalImpl(props) {
  let kids = [];
  const treeMarker = document.createTextNode(""), startMarker = document.createTextNode(""), endMarker = document.createTextNode(""), mount = () => props.mount || document.body, content = createMemo2(() => {
    const prev = claimPortal;
    kids = [];
    claimPortal = (n) => kids.push(n);
    try {
      return [startMarker, props.children];
    } finally {
      claimPortal = prev;
    }
  }, {
    ssrSource: "client",
    loadingValue: undefined
  });
  claimPortal && claimPortal(startMarker);
  createRenderEffect2(() => [mount(), content(), getOwner()], ([, c, owner]) => {
    const m = untrack(mount);
    m.insertBefore(endMarker, kids.find((k) => k.parentNode === m) || null);
    const dispose = runWithOwner(owner, () => createRoot2((d) => {
      installHostTagging();
      insert(m, c, endMarker, undefined, {
        host: () => treeMarker.parentNode
      });
      return d;
    }));
    return () => {
      dispose();
      let c = startMarker;
      while (c) {
        const n = c.nextSibling;
        m.removeChild(c);
        if (c === endMarker)
          break;
        c = n;
      }
    };
  }, {
    schedule: true,
    ssrSource: "client"
  });
  createEffect2(mount, () => {
    const m = untrack(mount);
    const ownerRoot = getDelegatedRoot(treeMarker);
    if (!ownerRoot || ownerRoot.contains(m))
      return;
    registerDelegatedContainer(m, ownerRoot);
    return () => unregisterDelegatedContainer(m, ownerRoot);
  }, {
    ssrSource: "client"
  });
  if (sharedConfig2.hydrating)
    return createMemo2(() => treeMarker, {
      ssrSource: "client",
      loadingValue: undefined
    });
  return treeMarker;
}
function dynamic(source, options) {
  return dynamicCore2(source, options, staticElement);
}
function staticElement(tag, props) {
  const hydrating = sharedConfig2.hydrating;
  const create = () => createElement(tag, untrack(() => props.is), untrack(() => props.xmlns));
  const el = hydrating ? getNextElement(create) : create();
  spread(el, props);
  if (hydrating)
    runHydrationEvents();
  return el;
}
function createElement(tagName, is = undefined, xmlns = undefined) {
  return xmlns ? document.createElementNS(xmlns, tagName, {
    is
  }) : SVGElements.has(tagName) ? document.createElementNS(Namespaces.svg, tagName) : MathMLElements.has(tagName) ? document.createElementNS(Namespaces.mathml, tagName) : document.createElement(tagName, {
    is
  });
}

// node_modules/@ui-sdk/core/dist/foundation/kernel/attrs.js
function openAttrs(open) {
  return {
    "data-open": open ? "" : undefined,
    "data-closed": open ? undefined : ""
  };
}
function checkedAttrs(checked) {
  return {
    "data-checked": checked === true ? "" : undefined,
    "data-unchecked": checked === false ? "" : undefined,
    "data-indeterminate": checked === "indeterminate" ? "" : undefined
  };
}
var unsafeIdPart = /[\s%]/;
function idPart(value) {
  return unsafeIdPart.test(value) ? value.replace(/[\s%]/g, encodeURIComponent) : value;
}

// node_modules/@ui-sdk/core/dist/foundation/kernel/details.js
var dismissReasons = [
  "escape-key",
  "outside-press",
  "focus-out",
  "window-blur",
  "back",
  "swipe"
];
function isDismissal(reason) {
  return dismissReasons.includes(reason);
}
var programmaticReasons = /* @__PURE__ */ new Set([
  "image-load",
  "image-error",
  "imperative",
  "item-removed",
  "unmount",
  "reset",
  "restore",
  "timeout",
  "resize",
  "page-hide"
]);
var cause;
function resolveSource2(reason, eventSource) {
  if (cause === "agent") {
    return cause;
  }
  if (programmaticReasons.has(reason)) {
    return "programmatic";
  }
  if (eventSource) {
    const source = eventSource();
    return source === "programmatic" && cause ? cause : source;
  }
  return cause ?? "programmatic";
}
function withSource(source, run) {
  const outer = cause;
  cause = source;
  try {
    return run();
  } finally {
    cause = outer;
  }
}
function createDetails(given, source, cancelable = true) {
  if (!cancelable) {
    return { ...given, source };
  }
  let canceled = false;
  return {
    ...given,
    source,
    cancel: () => {
      canceled = true;
    },
    get canceled() {
      return canceled;
    }
  };
}

// node_modules/@ui-sdk/core/dist/foundation/kernel/primitive.js
init_dev_stub();

// node_modules/@ui-sdk/core/dist/foundation/kernel/keep.js
init_dev_stub();
var lifecycles = /* @__PURE__ */ new WeakMap;
var making;
var deferring = false;
var destroying = 0;
function whileDestroying(run) {
  destroying++;
  try {
    run();
  } finally {
    destroying--;
  }
}
function withLifecycle(make) {
  const outer = making;
  const lifecycle = { starts: [] };
  making = lifecycle;
  let instance;
  try {
    instance = make();
  } finally {
    making = outer;
  }
  lifecycles.set(instance, lifecycle);
  if (outer) {
    outer.starts.push(() => {
      keep(instance);
      return () => release2(instance);
    });
  } else if (!deferring && typeof document !== "undefined") {
    keep(instance);
  }
  return instance;
}
function whenKept(start) {
  if (making) {
    making.starts.push(start);
  } else if (dev) {
    warn("`whenKept` runs only while an instance is made, so this work never starts.");
  }
}
function extendLifecycle(instance, run) {
  const outer = making;
  const added = { starts: [] };
  making = added;
  try {
    run();
  } finally {
    making = outer;
  }
  const lifecycle = lifecycles.get(instance);
  if (!lifecycle) {
    return;
  }
  lifecycle.starts.push(...added.starts);
  for (const start of lifecycle.stops ? added.starts : []) {
    const stop = start();
    if (stop) {
      lifecycle.stops.push(stop);
    }
  }
}
function keep(instance) {
  const lifecycle = lifecycles.get(instance);
  if (!lifecycle || lifecycle.stops) {
    return;
  }
  const stops = lifecycle.stops = [];
  for (const start of lifecycle.starts) {
    const stop = start();
    if (stop) {
      stops.push(stop);
    }
  }
}
function release2(instance) {
  const lifecycle = lifecycles.get(instance);
  const stops = lifecycle?.stops;
  if (!stops) {
    return;
  }
  lifecycle.stops = undefined;
  stops.forEach((stop) => stop());
}
function discard(instance) {
  release2(instance);
  lifecycles.delete(instance);
}

// node_modules/@ui-sdk/core/dist/foundation/kernel/controller.js
var attach = /* @__PURE__ */ Symbol.for("ui-sdk.controller.attach");
var detach = /* @__PURE__ */ Symbol.for("ui-sdk.controller.detach");
function attachController(controller, api) {
  controller?.[attach]?.(api);
}
function detachController(controller, api) {
  controller?.[detach]?.(api);
}
function connectController(context, api) {
  let current = context.options().controller;
  let kept = false;
  whenKept(() => {
    kept = true;
    attachController(current, api);
    return () => {
      kept = false;
      detachController(current, api);
    };
  });
  context.onOptions(({ controller }) => {
    if (controller === current) {
      return;
    }
    detachController(current, api);
    current = controller;
    if (kept) {
      attachController(controller, api);
    }
  });
}

// node_modules/@ui-sdk/core/dist/foundation/kernel/derive.js
var derivations = /* @__PURE__ */ new WeakMap;
function register(store, derivation) {
  let list = derivations.get(store);
  if (!list) {
    derivations.set(store, list = []);
  }
  list.push(derivation);
}
function deriveFromOptions(context, keys, derive) {
  register(context.store, {
    from: "options",
    keys,
    derive
  });
}
function withDerived(store, options, synced, state) {
  const list = derivations.get(store);
  if (!list) {
    return synced;
  }
  let result = synced ?? {};
  let copied = !synced;
  let hasKeys = !!synced;
  for (let index = 0;index < list.length; index++) {
    const derivation = list[index];
    if (!synced && derivation.from === "state") {
      continue;
    }
    const next = hasKeys ? { ...state, ...result } : state;
    const derived = derivation.from === "state" ? store.view(next, () => derivation.derive(next)) : derivation.derive(result, state, options);
    if (!derived && derivation.from === "options") {
      continue;
    }
    if (!copied) {
      result = { ...result };
      copied = true;
    }
    for (let keyIndex = 0;keyIndex < derivation.keys.length; keyIndex++) {
      const key = derivation.keys[keyIndex];
      if (derived && key in derived) {
        result[key] = derived[key];
        hasKeys = true;
      } else if (derivation.from === "state") {
        result[key] = next[key];
        hasKeys = true;
      }
    }
  }
  return hasKeys ? result : undefined;
}
var derives = (store) => derivations.has(store);

// node_modules/@ui-sdk/core/dist/foundation/kernel/primitive.js
init_part();
init_store();

// node_modules/@ui-sdk/core/dist/foundation/kernel/watchers.js
var watchers = {};
var earlier = /* @__PURE__ */ new Set;
var watchLater = /* @__PURE__ */ new WeakMap;
function watchWhileKept(instance, parts, definition, options) {
  whenKept(() => {
    let unwatch;
    let waiting;
    let entry;
    if (watchers.add) {
      unwatch = watchers.add(instance, parts, definition, options);
    } else if (typeof document !== "undefined") {
      earlier.add(waiting = new WeakRef(instance));
      entry = { parts, definition, options };
      watchLater.set(instance, entry);
      if (earlier.size % 1000 === 0) {
        for (const old of earlier) {
          if (!old.deref()) {
            earlier.delete(old);
          }
        }
      }
    }
    return () => {
      (unwatch ?? entry?.unwatch)?.();
      unwatch = undefined;
      if (entry) {
        entry.unwatch = undefined;
      }
      if (waiting) {
        earlier.delete(waiting);
        waiting = undefined;
      }
    };
  });
}

// node_modules/@ui-sdk/core/dist/foundation/kernel/primitive.js
function definePrimitive(definition) {
  const slots = definition.slots((slot) => slot);
  const name = definition.name;
  const label = definition.label ?? name;
  const slotNames = {};
  for (const slot in slots) {
    slotNames[slot] = slot === "root" ? name : `${name}-${slot}`;
  }
  if (dev) {
    checkRoles(slots, { component: label });
  }
  const make = (initialOptions) => {
    let options = initialOptions;
    const id = initialOptions.id;
    const base = definition.state(options);
    const initialSynced = definition.sync?.(options);
    const initial = initialSynced ? { ...base, ...initialSynced } : base;
    const store = createStore2(initial, definition.live ?? noLive);
    let destroys;
    let optionsListeners;
    const from = dev ? { component: label, id } : undefined;
    const controlled = dev ? (definition.controlled ?? ["open", "value", "checked"]).filter((key) => (key in store.get())) : noControlled;
    if (dev) {
      checkControlled(from, controlled, options);
    }
    const baseSlots = dev ? warnMissing(slots, from) : slots;
    let used;
    function use(feature) {
      if (used?.has(feature)) {
        return;
      }
      if (!used) {
        used = /* @__PURE__ */ new Set;
        owner.slots = Object.create(baseSlots);
      }
      used.add(feature);
      Object.assign(owner.slots, feature.slots);
      wake();
      feature.extend?.(api);
    }
    const owner = {
      name,
      label,
      slots: baseSlots,
      slotNames,
      parts: /* @__PURE__ */ new Map,
      keyed: /* @__PURE__ */ new Map,
      rank: 0
    };
    const { parts } = owner;
    function keyOf(props = {}) {
      return props.id ?? (props.value == null ? "" : String(props.value));
    }
    let viewedParts;
    function part(slot, props = {}, rendering = false) {
      const key = keyOf(props);
      const entry = owner.keyed.get(slot);
      let found = entry instanceof Map ? entry.get(key) : entry?.key === key ? entry : undefined;
      if (!found) {
        const mapKey = `${slot}:${key}`;
        found = owner.sleeping ? new AsleepPart(slot, key, mapKey, id, store, props, owner) : {
          slot,
          key,
          mapKey,
          id,
          api,
          store,
          props,
          el: undefined,
          owner,
          leases: 0
        };
        enlist(found);
        if (rendering) {
          provisional(found);
        }
      } else if (rendering) {
        return found;
      }
      found.props = props;
      propsRendered(found);
      return found;
    }
    function element(slot, key) {
      if (key === undefined) {
        for (const part2 of ordered(owner).values()) {
          if (part2.slot === slot && part2.el?.isConnected) {
            return part2.el;
          }
        }
        return;
      }
      const el = parts.get(`${slot}:${key}`)?.el;
      return el?.isConnected ? el : undefined;
    }
    const context = {
      id,
      label,
      store,
      options: () => options,
      onOptions: (listener) => {
        (optionsListeners ??= []).push(listener);
      },
      onDestroy: (cleanup) => {
        (destroys ??= []).push(cleanup);
      },
      parts: () => ordered(owner).values(),
      element,
      props: (slot, key = "") => {
        const shown = viewedParts?.[slot];
        return shown && keyOf(shown) === key ? shown : parts.get(`${slot}:${key}`)?.props;
      }
    };
    let api = undefined;
    function build() {
      api = definition.api(context);
      owner.api = api;
      connectController(context, api);
      if (dev) {
        for (const action of definition.agent?.actions ?? []) {
          if (typeof api[action] !== "function") {
            warn(`lists \`${action}\` in \`agent.actions\`, but its api has no such method.`, from);
          }
        }
      }
    }
    let waking = false;
    function wake() {
      const { sleeping } = owner;
      if (!sleeping || waking) {
        return;
      }
      waking = true;
      extendLifecycle(instance, build);
      owner.sleeping = undefined;
      for (const bind of [...sleeping.binds]) {
        bind();
      }
    }
    if (definition.asleep?.(options)) {
      owner.sleeping = { wake, binds: /* @__PURE__ */ new Set };
    } else {
      build();
    }
    let handing = false;
    let following = false;
    let destroyed = false;
    const syncFrom = (options2, state) => withDerived(store, options2, definition.sync?.(options2), state);
    const instance = {
      types: undefined,
      name,
      id,
      get: store.get,
      subscribe: store.subscribe,
      get api() {
        wake();
        return api;
      },
      part,
      use,
      preview(next) {
        const synced = syncFrom({ ...next, id }, store.get());
        const current = store.get();
        for (const key in synced) {
          if (!sameValue(current[key], synced[key])) {
            return { ...current, ...synced };
          }
        }
      },
      get derives() {
        return derives(store);
      },
      view(state, read, around) {
        const outer = viewedParts;
        viewedParts = around;
        try {
          return store.view(state, read);
        } finally {
          viewedParts = outer;
        }
      },
      setOptions(next) {
        const held = heldState(store);
        const arriving = next.id === id ? next : { ...next, id };
        const shown = dev && following ? syncFrom(arriving, held) : undefined;
        options = arriving;
        if (dev) {
          checkControlled(from, controlled, options);
        }
        if (owner.sleeping && !definition.asleep(options)) {
          wake();
        }
        const synced = syncFrom(options, held);
        if (dev && shown) {
          const torn = tornKeys(shown, synced, held);
          if (torn.length) {
            emit({ type: "relay", ...from, keys: torn });
          }
        }
        let source;
        handing = true;
        try {
          if (optionsListeners) {
            for (const listener of optionsListeners) {
              source = listener(options, synced) ?? source;
            }
          }
          const landing = heldState(store) === held ? synced : syncFrom(options, heldState(store));
          if (landing) {
            withSource(source, () => store.set(landing, true));
          }
        } finally {
          handing = false;
        }
      },
      startState: (next) => definition.state({ ...next, id }),
      follow(current) {
        following = true;
        let last;
        let synced;
        const read = (state = heldState(store), before) => {
          if (before) {
            return syncFrom({ ...before, id }, state);
          }
          if (destroyed) {
            return synced;
          }
          const options2 = current();
          if (last?.options !== options2 || last.state !== state) {
            last = { options: options2, state };
            synced = syncFrom({ ...options2, id }, state);
          }
          return synced;
        };
        store.follow(read);
        if (dev) {
          store.subscribe((_, delivered, keys) => {
            if (handing && !delivered && !isMeasuring()) {
              emit({ type: "relay", ...from, keys: [...keys] });
            }
          });
        }
        return read;
      },
      destroy() {
        if (destroyed) {
          return;
        }
        destroyed = true;
        discard(instance);
        if (destroys) {
          whileDestroying(() => {
            for (let index = 0;index < destroys.length; index++) {
              destroys[index]();
            }
          });
        }
        if (dev) {
          emit({ type: "instance", action: "destroy", ...from, controlled });
        }
      }
    };
    standFor(instance, store);
    watchWhileKept(instance, parts, definition, context.options);
    if (dev) {
      emit({ type: "instance", action: "create", ...from, controlled });
    }
    return instance;
  };
  const create = (initialOptions) => withLifecycle(() => make(initialOptions));
  Object.defineProperty(create, "name", { value: name });
  return Object.assign(create, {
    options: definition.options,
    slots
  });
}
function tornKeys(shown, landed, held) {
  const before = shown;
  const after = landed ?? {};
  const base = held;
  const keys = /* @__PURE__ */ new Set([...Object.keys(before), ...Object.keys(after)]);
  return [...keys].filter((key) => !sameValue(key in before ? before[key] : base[key], key in after ? after[key] : base[key]));
}
var noLive = [];
var noControlled = [];
var schemas = /* @__PURE__ */ new WeakMap;
function schemaOf(primitive) {
  let schema = schemas.get(primitive);
  if (!schema) {
    const { options, slots = {} } = primitive;
    schema = {
      options: { debug: "boolean", ...options },
      slots: Object.fromEntries(Object.entries(slots).map(([slot, def]) => [
        slot,
        def.props ?? {}
      ]))
    };
    schemas.set(primitive, schema);
  }
  return schema;
}

// node_modules/@ui-sdk/core/dist/index.js
init_events();

// node_modules/@ui-sdk/core/dist/foundation/kernel/trusted.js
var trusted = (event) => event.isTrusted;

// node_modules/@ui-sdk/core/dist/foundation/kernel/modality.js
var modality = "pointer";
var installed = false;
var scheduled3 = false;
var restoring = false;
var moving = false;
var windowLeft = false;
var lastPointer = "mouse";
var pointerPressed = false;
var forgetPointerPress = () => pointerPressed = false;
var keyTarget = null;
var forgetKeyTarget = () => keyTarget = null;
function noteKey(event) {
  if (event.key !== "Enter" && event.key !== " ") {
    return;
  }
  keyTarget = event.target;
  setTimeout(forgetKeyTarget);
}
function noteKeydown(event) {
  noteKey(event);
  windowLeft = false;
  const modifierOnly = event.metaKey || event.ctrlKey || event.altKey || /^(Meta|Control|Alt|Shift)$/.test(event.key);
  if (event.key === "Tab" || !modifierOnly) {
    modality = "keyboard";
  }
}
function notePress(event) {
  modality = "pointer";
  windowLeft = false;
  if (!("pointerType" in event)) {
    if (!pointerPressed) {
      lastPointer = "touch";
    }
    return;
  }
  pointerPressed = true;
  setTimeout(forgetPointerPress);
  const type = event.pointerType;
  lastPointer = isSyntheticPointer(event) ? "virtual" : type === "touch" || type === "pen" ? type : "mouse";
}
function install() {
  if (installed || typeof document === "undefined") {
    return;
  }
  installed = true;
  document.addEventListener("keydown", noteKeydown, true);
  document.addEventListener("keyup", noteKey, true);
  document.addEventListener("pointerdown", notePress, true);
  document.addEventListener("touchstart", notePress, {
    capture: true,
    passive: true
  });
  window.addEventListener("blur", (event) => {
    if (event.target === window) {
      windowLeft = true;
    }
  });
}
function trackInput() {
  if (installed || scheduled3) {
    return;
  }
  scheduled3 = true;
  queueMicrotask(install);
}
function isSyntheticPointer(event) {
  if (event.type === "pointermove") {
    return false;
  }
  if (event.width === 0 && event.height === 0 && event.pressure === 0) {
    return true;
  }
  return event.pointerType === "mouse" && event.width === 1 && event.height === 1 && event.pressure === 0 && event.detail === 0;
}
function clickSource(event) {
  if (event.detail > 0) {
    return lastPointer;
  }
  const fromKey = !!keyTarget && keyTarget.contains(event.target);
  return fromKey ? "keyboard" : "virtual";
}
var currentSource = () => modality === "keyboard" ? "keyboard" : lastPointer;
function sourceOf(event) {
  install();
  if (!event) {
    return currentSource();
  }
  if (!trusted(event)) {
    return "programmatic";
  }
  if (event.type.startsWith("key")) {
    return "keyboard";
  }
  if (event.type.startsWith("touch")) {
    return "touch";
  }
  if (event.type === "click") {
    return clickSource(event);
  }
  const pointerType = event.pointerType;
  if (pointerType === "mouse" || pointerType === "touch" || pointerType === "pen") {
    return isSyntheticPointer(event) ? "virtual" : pointerType;
  }
  if ("button" in event) {
    return lastPointer;
  }
  return currentSource();
}
function isFocusFromKeyboard() {
  install();
  return modality === "keyboard" && !restoring && !moving && !windowLeft;
}
function restoreFocus(el) {
  install();
  restoring = true;
  try {
    el.focus({ preventScroll: true });
  } finally {
    restoring = false;
  }
}
function moveFocus(el) {
  install();
  moving = true;
  try {
    el.focus({ preventScroll: true });
  } finally {
    moving = false;
  }
}

// node_modules/@ui-sdk/core/dist/foundation/kernel/change.js
init_dev_stub();

// node_modules/@ui-sdk/core/dist/foundation/kernel/option-names.js
var capitalized = (key) => `${key[0].toUpperCase()}${key.slice(1)}`;
var callbackName = (key, kind) => `on${capitalized(key)}${kind}`;
var defaultName = (key) => `default${capitalized(key)}`;

// node_modules/@ui-sdk/core/dist/foundation/kernel/change.js
init_store();
function debug(context, key, value, reason, source) {
  if (dev && context.options().debug) {
    console.debug(`[ui-sdk] ${context.label}#${context.id} ${key}: ${String(value)} (${reason}, ${source})`);
  }
}
function changeFrom(context, source) {
  const { store, options } = context;
  const requested = /* @__PURE__ */ new Map;
  const asked = /* @__PURE__ */ new Map;
  const changing = /* @__PURE__ */ new Map;
  context.onOptions((next, synced) => {
    if (dev) {
      heardControlled(requested, next);
    }
    if (!synced) {
      return;
    }
    let source2;
    for (const [key, entry] of requested) {
      if (!(key in synced)) {
        continue;
      }
      if (sameValue(synced[key], entry.value)) {
        source2 = entry.source;
      }
      requested.delete(key);
    }
    return source2;
  });
  if (dev) {
    context.onDestroy(() => forgetControlled(requested));
  }
  return (key, value, details) => {
    if (changing.has(key) && sameValue(changing.get(key), value)) {
      return false;
    }
    const ask = (asked.get(key) ?? 0) + 1;
    asked.set(key, ask);
    const previous = store.get()[key];
    if (sameValue(previous, value)) {
      return false;
    }
    const { reason, event } = details;
    const callbackDetails = createDetails(details, details.source ?? source(reason, event));
    if (dev) {
      checkEvent(reason, event, { component: context.label, id: context.id });
    }
    debug(context, key, value, reason, callbackDetails.source);
    const current = options();
    const isControlled = current[key] !== undefined;
    const outer = changing.has(key);
    const outerValue = changing.get(key);
    changing.set(key, value);
    try {
      withSource(callbackDetails.source, () => {
        const name = callbackName(key, "Change");
        const callback = current[name];
        if (typeof callback === "function") {
          const prevented = dev && !!event?.defaultPrevented;
          callback(value, callbackDetails);
          if (dev) {
            checkPrevented(name, prevented, callbackDetails, {
              component: context.label,
              id: context.id
            });
          }
        }
        const askedInside = asked.get(key) !== ask;
        if (!callbackDetails.canceled && !isControlled && !askedInside) {
          store.set({ [key]: value });
        }
      });
    } finally {
      if (outer) {
        changing.set(key, outerValue);
      } else {
        changing.delete(key);
      }
    }
    if (dev) {
      emit({
        type: "change",
        component: context.label,
        id: context.id,
        key,
        value,
        reason,
        source: callbackDetails.source,
        canceled: callbackDetails.canceled,
        controlled: isControlled
      });
    }
    if (callbackDetails.canceled) {
      return false;
    }
    watchers.change?.(context.id, key, value, callbackDetails, previous);
    if (isControlled) {
      requested.set(key, { value, source: callbackDetails.source });
      if (dev) {
        expectControlled(requested, {
          component: context.label,
          id: context.id,
          key,
          value,
          reason,
          source: callbackDetails.source
        }, () => options()[key]);
      }
    }
    return true;
  };
}

// node_modules/@ui-sdk/core/dist/foundation/kernel/input-source.js
var changeSource = (reason, event) => resolveSource2(reason, event && (() => sourceOf(event)));
function inputSource() {
  trackInput();
  return changeSource;
}
function createChange(context, source = inputSource()) {
  return changeFrom(context, source);
}

// node_modules/@ui-sdk/core/dist/foundation/storage/storage.js
var readSaved = `function(k,i){var c=window.__uiSdkStorage||(window.__uiSdkStorage={}),n=k+":"+i;if(!(n in c)){var s=null;try{if(k==="cookie"){var m=("; "+document.cookie).split("; "+encodeURIComponent(i)+"=");if(m.length>1)s=decodeURIComponent(m[1].split(";")[0])}else s=(k==="local"?localStorage:sessionStorage).getItem(i)}catch(e){}c[n]=s}return c[n]}`;
var seed2 = `function(k,i,a,v){try{var s=(${readSaved})(k,i),t=document.currentScript,r=t&&t.previousElementSibling;if(r&&s!==null&&v.indexOf(s)>-1)r.setAttribute(a,s)}catch(e){}}`;
var literal = (value) => JSON.stringify(value).replace(/</g, "\\u003c");

// node_modules/@ui-sdk/core/dist/foundation/preferences/preference.js
var checkAttribute = (attribute) => {
  if (!/^data-[a-z0-9-]+$/.test(attribute)) {
    throw new Error(`A preference only shows itself on data-* attributes, not "${attribute}".`);
  }
};
function followIn(source, store, key) {
  const write = () => {
    const next = source.get();
    if (store.get()[key] !== next) {
      store.set({ [key]: next });
    }
  };
  let stopped = false;
  let unsubscribe;
  queueMicrotask(() => {
    if (stopped) {
      return;
    }
    unsubscribe = source.subscribe(write);
    write();
  });
  return () => {
    stopped = true;
    unsubscribe?.();
  };
}
function createPreference(options) {
  checkAttribute(options.attribute);
  const { storage, values } = options;
  const isValue = (value2) => value2 != null && values.includes(value2);
  if (!isValue(options.defaultValue)) {
    throw new Error(`"${options.defaultValue}" isn't one of the preference's values.`);
  }
  let synced = storage?.readsOnServer ? storage.get() : undefined;
  const startValue = isValue(synced) ? synced : options.defaultValue;
  let value = startValue;
  const initialState = { value: startValue };
  let state = initialState;
  const listeners = /* @__PURE__ */ new Set;
  let peeked;
  let changed = false;
  const shown = () => {
    if (synced !== undefined || changed || !storage || storage.readsOnServer) {
      return value;
    }
    peeked ??= storage.get();
    return isValue(peeked) ? peeked : value;
  };
  const get = () => {
    const current = shown();
    if (state.value !== current) {
      state = { value: current };
    }
    return state;
  };
  const set = (next, change = {}) => {
    if (next === shown() || !isValue(next)) {
      return false;
    }
    const reason = change.reason ?? "imperative";
    const details = createDetails({ reason, event: change.event }, changeSource(reason, change.event));
    options.onValueChange?.(next, details);
    if (details.canceled) {
      return false;
    }
    value = next;
    changed = true;
    if (reason !== "restore" && reason !== "storage-sync" && storage?.set(next)) {
      synced = next;
    }
    const current = get();
    for (const listener of [...listeners]) {
      listener(current);
    }
    return true;
  };
  let unwatch;
  const subscribe = (listener) => {
    const entry = (state2) => listener(state2);
    listeners.add(entry);
    if (listeners.size === 1 && storage) {
      const current = storage.get();
      if (current !== synced) {
        const first = synced === undefined;
        synced = current;
        if (isValue(current)) {
          set(current, { reason: "restore" });
        } else if (!first) {
          set(options.defaultValue, { reason: "restore" });
        }
      }
      unwatch = storage.subscribe((next) => {
        synced = next;
        set(isValue(next) ? next : options.defaultValue, {
          reason: "storage-sync"
        });
      });
    }
    return () => {
      if (!listeners.delete(entry) || listeners.size > 0) {
        return;
      }
      unwatch?.();
      unwatch = undefined;
    };
  };
  return {
    attribute: options.attribute,
    global: options.global ?? false,
    values,
    defaultValue: options.defaultValue,
    storage,
    initialState,
    get,
    set,
    subscribe,
    follow: (store, key) => followIn({ get, subscribe }, store, key)
  };
}
function preferencesScript(preferences) {
  const list = preferences.map((preference) => {
    checkAttribute(preference.attribute);
    const { storage } = preference;
    return [
      storage?.kind ?? null,
      storage?.id ?? null,
      preference.attribute,
      preference.global,
      preference.values,
      preference.defaultValue
    ];
  });
  return `(function(r,p){var t=document.currentScript,e=t&&t.parentElement;for(var j=0;j<p.length;j++){try{var x=p[j],s=x[0]?r(x[0],x[1]):null;if(x[4].indexOf(s)<0)s=x[5];var o=x[3]?document.documentElement:e;if(o)o.setAttribute(x[2],s)}catch(n){}}})(${readSaved},${literal(list)})`;
}

// node_modules/@ui-sdk/core/dist/foundation/preferences/color-scheme.js
init_env();
var sharedByView = /* @__PURE__ */ new WeakMap;
function sharedOf(view) {
  if (!view || typeof view.matchMedia !== "function") {
    return;
  }
  let shared = sharedByView.get(view);
  if (shared) {
    return shared;
  }
  const query = view.matchMedia("(prefers-color-scheme: dark)");
  const listeners = /* @__PURE__ */ new Set;
  shared = {
    query,
    supported: query.media !== "not all",
    listeners,
    notify: () => {
      for (const listener of [...listeners]) {
        listener();
      }
    }
  };
  sharedByView.set(view, shared);
  return shared;
}
var resolve2 = (value, system) => value === "system" ? system : value;
function createColorScheme(options = {}) {
  const initial = options.initial ?? "unknown";
  const choice = createPreference({
    values: ["system", "light", "dark"],
    defaultValue: options.defaultValue ?? "system",
    attribute: "data-color-scheme",
    global: options.global,
    storage: options.storage,
    onValueChange: options.onValueChange
  });
  const shared = () => sharedOf(options.view ?? (isBrowser ? window : undefined));
  const listeners = /* @__PURE__ */ new Set;
  const systemNow = () => {
    const current = shared();
    const system = current?.supported ? current.query.matches ? "dark" : "light" : initial;
    return system;
  };
  const snapshot = (value, system) => {
    const next = {
      value,
      system,
      resolved: resolve2(value, system)
    };
    return next;
  };
  const initialState = snapshot(choice.initialState.value, initial);
  let state = initialState;
  const get = () => {
    const value = choice.get().value;
    const system = systemNow();
    if (state.value !== value || state.system !== system) {
      state = snapshot(value, system);
    }
    return state;
  };
  const notify = () => {
    const next = get();
    for (const listener of [...listeners]) {
      listener(next);
    }
  };
  let lastSystem;
  const onSystem = () => {
    const system = systemNow();
    if (system === lastSystem) {
      return;
    }
    lastSystem = system;
    if (system !== "unknown") {
      options.onSystemValueChange?.(system);
    }
    notify();
  };
  let unwatchChoice;
  const subscribe = (listener) => {
    const entry = (state2) => listener(state2);
    listeners.add(entry);
    const current = shared();
    if (listeners.size === 1) {
      if (current?.supported) {
        lastSystem = systemNow();
        if (current.listeners.size === 0) {
          current.query.addEventListener("change", current.notify);
        }
        current.listeners.add(onSystem);
      }
      unwatchChoice = choice.subscribe(notify);
    }
    return () => {
      if (!listeners.delete(entry) || listeners.size > 0) {
        return;
      }
      unwatchChoice?.();
      unwatchChoice = undefined;
      if (!current?.listeners.delete(onSystem)) {
        return;
      }
      if (current.listeners.size === 0) {
        current.query.removeEventListener("change", current.notify);
      }
    };
  };
  return {
    attribute: choice.attribute,
    global: choice.global,
    values: choice.values,
    defaultValue: choice.defaultValue,
    storage: choice.storage,
    initialState,
    get,
    set: choice.set,
    subscribe,
    follow: (store, key) => followIn({ get, subscribe }, store, key)
  };
}

// node_modules/@ui-sdk/core/dist/foundation/text/locale.js
function toLocale(tag) {
  try {
    return Intl.getCanonicalLocales(tag ? tag.split(/[.@]/)[0].replaceAll("_", "-") : [])[0];
  } catch {}
}
function userLocale() {
  if (typeof navigator === "undefined") {
    return;
  }
  return toLocale(navigator.languages?.[0] ?? navigator.language);
}
function pageLocale(el) {
  if (typeof document === "undefined") {
    return;
  }
  const lang = (el ?? document.documentElement).closest("[lang]")?.getAttribute("lang");
  return toLocale(lang) ?? userLocale();
}
function bindPageLocale(el, set) {
  const read = () => set(pageLocale(el) ?? null);
  if (el.isConnected) {
    read();
  } else {
    queueMicrotask(read);
  }
}
var localeOf = (state) => state.locale ?? state.pageLocale ?? "en-US";

// node_modules/@ui-sdk/core/dist/foundation/text/match.js
var latinLetters = "abcdefghijklmnopqrstuvwxyz";
var diacritics = /\p{Diacritic}/gu;
var latin = /\p{Script=Latin}/u;
var ascii = /^[\u0000-\u007f]*$/;
var specialCase = /^(tr|az|lt)\b/i;
function createFolder(locale) {
  const collator = new Intl.Collator(locale, {
    sensitivity: "base",
    usage: "search"
  });
  const lower = specialCase.test(locale ?? "") ? (text) => text.toLocaleLowerCase(locale) : (text) => text.toLowerCase();
  const chars = /* @__PURE__ */ new Map;
  const texts = /* @__PURE__ */ new Map;
  function foldChar(char) {
    let folded = chars.get(char);
    if (folded !== undefined) {
      return folded;
    }
    const lowered = lower(char);
    if (char < "") {
      chars.set(char, lowered);
      return lowered;
    }
    const stripped = lower(char.normalize("NFD").replace(diacritics, ""));
    if (stripped.length === char.length && stripped !== lowered && collator.compare(char, stripped) === 0) {
      folded = stripped;
    } else if (latin.test(char)) {
      folded = [...latinLetters].find((letter) => collator.compare(char, letter) === 0);
    }
    folded ??= lowered.length === char.length ? lowered : char;
    chars.set(char, folded);
    return folded;
  }
  function fold(text) {
    let folded = texts.get(text);
    if (folded !== undefined) {
      return folded;
    }
    if (ascii.test(text)) {
      folded = lower(text);
    } else {
      folded = "";
      for (const char of text) {
        folded += foldChar(char);
      }
    }
    if (texts.size > 50000) {
      texts.clear();
    }
    texts.set(text, folded);
    return folded;
  }
  return { locale, fold };
}
var folder;
var folderVersion = 0;
var watching = false;
function userFolder() {
  if (folder) {
    return folder;
  }
  if (!watching && typeof window !== "undefined" && typeof window.addEventListener === "function") {
    watching = true;
    window.addEventListener("languagechange", () => {
      folderVersion++;
      folder = undefined;
    });
  }
  folderVersion++;
  return folder = createFolder(userLocale());
}
var foldText = (text) => (folder ?? userFolder()).fold(text);

// node_modules/@ui-sdk/core/dist/foundation/text/typeahead.js
function normalize2(text) {
  const folded = foldText(text);
  const length = folded.length;
  if (!length) {
    return folded;
  }
  const first = folded.charCodeAt(0);
  const last = folded.charCodeAt(length - 1);
  if (first > 32 && first < 127 && last > 32 && last < 127) {
    return folded;
  }
  return folded.trim();
}
function collectText(node) {
  let text = "";
  for (let child = node.firstChild;child; child = child.nextSibling) {
    if (child.nodeType === 3) {
      text += child.nodeValue;
    } else if (child.nodeType === 1) {
      const element = child;
      if (element.hasAttribute("hidden") || element.hasAttribute("aria-hidden") && element.getAttribute("aria-hidden") === "true") {
        continue;
      }
      text += element.firstElementChild ? collectText(element) : element.textContent ?? "";
    }
  }
  return text;
}
function textOf(el) {
  if (el.hasAttribute("aria-hidden") && el.getAttribute("aria-hidden") === "true") {
    return "";
  }
  if (!el.firstElementChild) {
    return el.textContent ?? "";
  }
  return collectText(el);
}
function labelOf(el) {
  const text = textOf(el).replace(/\s+/g, " ").trim();
  return text || (el.getAttribute("aria-label") ?? "");
}
function searchStart(current, query) {
  return query.length === 1 ? current + 1 : Math.max(current, 0);
}
function createTypeahead(timeout = 500) {
  let query = "";
  let lastKey = "";
  let stepping = false;
  let timer;
  function reset() {
    query = "";
    lastKey = "";
    stepping = false;
    clearTimeout(timer);
  }
  function scan(labels, prefix, start) {
    const count = labels.length;
    for (let step = 0;step < count; step++) {
      const index = ((start + step) % count + count) % count;
      if (normalize2(labels[index]).startsWith(prefix)) {
        return index;
      }
    }
    return -1;
  }
  function search(key, labels, current) {
    if (key.length !== 1 || key === " " && !query) {
      return -1;
    }
    clearTimeout(timer);
    timer = setTimeout(reset, timeout);
    const char = normalize2(key) || key;
    stepping = char === lastKey && (stepping || query.length === 1);
    lastKey = char;
    query += char;
    if (stepping) {
      const whole = scan(labels, query, Math.max(current, 0));
      return whole !== -1 ? whole : scan(labels, char, searchStart(current, char));
    }
    return scan(labels, query, searchStart(current, query));
  }
  return Object.assign(search, { reset, active: () => query.length > 0 });
}

// node_modules/@ui-sdk/core/dist/foundation/kernel/order.js
var following = 4;
var isAfter = (node, later) => !!(node.compareDocumentPosition(later) & following);
var documentOrder = (a, b) => isAfter(a, b) ? -1 : 1;
var walkFrom = 16;
var walkPerEntry = 32;
function inDocumentOrder(entries) {
  const count = entries.length;
  if (count <= 1) {
    return entries;
  }
  const firstParent = entries[0].el.parentNode;
  if (firstParent) {
    let sameParent = true;
    let contiguous = true;
    for (let index = 1;index < count; index++) {
      const el = entries[index].el;
      if (el.parentNode !== firstParent) {
        sameParent = false;
        break;
      }
      if (contiguous && entries[index - 1].el.nextElementSibling !== el) {
        contiguous = false;
      }
    }
    if (sameParent) {
      if (contiguous) {
        return entries;
      }
      if ("firstElementChild" in firstParent) {
        const byElement = /* @__PURE__ */ new Map;
        for (let index = 0;index < count; index++) {
          byElement.set(entries[index].el, entries[index]);
        }
        const sorted = [];
        let budget = count * walkPerEntry;
        for (let child = firstParent.firstElementChild;child && budget--; child = child.nextElementSibling) {
          const entry = byElement.get(child);
          if (entry && sorted.push(entry) === count) {
            return sorted;
          }
        }
      }
    }
  }
  let container = count < walkFrom ? null : firstParent;
  while (container) {
    let containsAll = true;
    for (let index = 0;index < count; index++) {
      if (!container.contains(entries[index].el)) {
        containsAll = false;
        break;
      }
    }
    if (containsAll) {
      break;
    }
    container = container.parentNode;
  }
  if (container) {
    const byElement = /* @__PURE__ */ new Map;
    for (let index = 0;index < count; index++) {
      byElement.set(entries[index].el, entries[index]);
    }
    const sorted = [];
    const walker = entries[0].el.ownerDocument.createTreeWalker(container, 1);
    let budget = count * walkPerEntry;
    for (let node = container;node && budget--; node = walker.nextNode()) {
      const entry = byElement.get(node);
      if (entry && sorted.push(entry) === count) {
        return sorted;
      }
    }
  }
  return entries.sort((a, b) => documentOrder(a.el, b.el));
}
function createOrder() {
  const entries = /* @__PURE__ */ new Map;
  let order;
  let joined = [];
  let left = false;
  let moves;
  const watched = /* @__PURE__ */ new Set;
  const current = (entry) => entries.get(entry.key) === entry;
  function watch(added, list) {
    moves ??= new MutationObserver(() => order = undefined);
    const last = list[list.length - 1]?.el;
    for (const { el } of added) {
      for (let node = el.parentNode;node && !watched.has(node); node = node.parentNode) {
        watched.add(node);
        moves.observe(node, { childList: true });
        if (node.contains(last)) {
          break;
        }
      }
    }
  }
  function sorted() {
    const connected = [];
    for (const entry of entries.values()) {
      if (entry.el.isConnected) {
        connected.push(entry);
      }
    }
    const list = inDocumentOrder(connected);
    if (list.length < entries.size) {
      return list;
    }
    if (typeof MutationObserver !== "undefined") {
      moves?.disconnect();
      watched.clear();
      watch(list, list);
    }
    return order = list;
  }
  function updated(kept) {
    const added = joined.filter(current);
    if (added.some((entry) => !entry.el.isConnected)) {
      return;
    }
    const list = kept.filter(current);
    if (added.length * Math.log2(list.length + 2) > list.length) {
      return;
    }
    for (const entry of added) {
      let low = 0;
      let high = list.length;
      while (low < high) {
        const middle = low + high >> 1;
        if (isAfter(list[middle].el, entry.el)) {
          low = middle + 1;
        } else {
          high = middle;
        }
      }
      list.splice(low, 0, entry);
    }
    if (moves) {
      watch(added, list);
    }
    return list;
  }
  return {
    list() {
      if (moves?.takeRecords().length) {
        order = undefined;
      }
      if (order && (joined.length || left)) {
        order = updated(order);
      }
      joined = [];
      left = false;
      return order ?? sorted();
    },
    add(entry) {
      if (order && entries.has(entry.key)) {
        left = true;
      }
      entries.set(entry.key, entry);
      if (order) {
        joined.push(entry);
      }
      return () => {
        if (!current(entry)) {
          return;
        }
        entries.delete(entry.key);
        left = true;
        if (!entries.size) {
          moves?.disconnect();
          watched.clear();
          order = undefined;
        }
      };
    },
    get: (key) => entries.get(key),
    size: () => entries.size
  };
}

// node_modules/@ui-sdk/core/dist/foundation/platform/platform.js
init_env();
function supportsTopLayer() {
  return isBrowser && typeof HTMLElement.prototype.showPopover === "function";
}
function portalTarget(container) {
  if (container) {
    return container;
  }
  if (isBrowser && !supportsTopLayer()) {
    return document.body;
  }
  return null;
}
function activeElement(doc = document) {
  let active = doc.activeElement;
  while (active?.shadowRoot?.activeElement) {
    active = active.shadowRoot.activeElement;
  }
  return active;
}
function composedHops(node) {
  const hops = [node];
  let at = node;
  while (at) {
    const next = at.assignedSlot ?? at.parentNode ?? at.host;
    if (next && next !== at.parentNode) {
      hops.push(next);
    }
    at = next;
  }
  return hops;
}
function composedContains(container, node) {
  return composedHops(node).some((hop) => container.contains(hop));
}
function composedClosest(node, selector) {
  for (const hop of composedHops(node)) {
    const found = hop.closest?.(selector);
    if (found) {
      return found;
    }
  }
  return null;
}
var platformOverride;
var apple;
function isApple() {
  if (platformOverride) {
    return platformOverride === "apple";
  }
  return apple ??= isBrowser && /Mac|iPhone|iPad|iPod/.test(navigator.platform || navigator.userAgent);
}
function initialApple() {
  return platformOverride === "apple";
}
var keyNames = {
  alt: "Alt",
  option: "Alt",
  opt: "Alt",
  shift: "Shift",
  ctrl: "Control",
  control: "Control",
  cmd: "Meta",
  command: "Meta",
  meta: "Meta",
  backspace: "Backspace",
  delete: "Delete",
  del: "Delete",
  enter: "Enter",
  return: "Enter",
  escape: "Escape",
  esc: "Escape",
  tab: "Tab",
  space: "Space",
  up: "ArrowUp",
  down: "ArrowDown",
  left: "ArrowLeft",
  right: "ArrowRight",
  arrowup: "ArrowUp",
  arrowdown: "ArrowDown",
  arrowleft: "ArrowLeft",
  arrowright: "ArrowRight",
  home: "Home",
  end: "End",
  pageup: "PageUp",
  pagedown: "PageDown"
};
function ariaKeyshortcuts(shortcut, apple2 = isApple()) {
  return shortcut.split("+").map((key) => {
    const lower = key.toLowerCase();
    if (lower === "mod") {
      return apple2 ? "Meta" : "Control";
    }
    if (keyNames[lower]) {
      return keyNames[lower];
    }
    return key.length > 1 ? key[0].toUpperCase() + key.slice(1) : key.toUpperCase();
  }).join("+");
}
var appleGlyphs = {
  Meta: "⌘",
  Control: "⌃",
  Alt: "⌥",
  Shift: "⇧",
  Backspace: "⌫",
  Delete: "⌦",
  Enter: "↩",
  Escape: "⎋",
  Tab: "⇥",
  Space: "␣",
  ArrowUp: "↑",
  ArrowDown: "↓",
  ArrowLeft: "←",
  ArrowRight: "→",
  PageUp: "⇞",
  PageDown: "⇟",
  Home: "↖",
  End: "↘"
};
var names2 = {
  Control: "Ctrl",
  Delete: "Del",
  Escape: "Esc",
  ArrowUp: "Up",
  ArrowDown: "Down",
  ArrowLeft: "Left",
  ArrowRight: "Right"
};
function formatShortcut(shortcut, apple2 = isApple()) {
  const aria = ariaKeyshortcuts(shortcut, apple2);
  if (!aria) {
    return "";
  }
  const keys = aria.split("+");
  const text = apple2 ? keys.map((key) => appleGlyphs[key] ?? key).join("") : keys.map((key) => names2[key] ?? key).join("+");
  return `⁦${text}⁩`;
}
function matchesKey(event, key) {
  const typed = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  if (key === "Space") {
    return typed === " ";
  }
  if (!/^[A-Z0-9]$/.test(key)) {
    return typed.toLowerCase() === key.toLowerCase();
  }
  if (typed === key.toLowerCase()) {
    return true;
  }
  if (/^[a-z0-9]$/.test(typed)) {
    return false;
  }
  return event.code === (/\d/.test(key) ? `Digit${key}` : `Key${key}`);
}
var parsed = [/* @__PURE__ */ new Map, /* @__PURE__ */ new Map];
function matchesShortcut(event, shortcut, apple2 = isApple()) {
  if (typeof event.key !== "string") {
    return false;
  }
  const cache = parsed[+apple2];
  let keys = cache.get(shortcut);
  if (!keys) {
    cache.set(shortcut, keys = ariaKeyshortcuts(shortcut, apple2).split("+"));
  }
  const key = keys.at(-1);
  const shift = keys.includes("Shift");
  const symbol = !shift && key.length === 1 && !/\d/.test(key) && key.toLowerCase() === key.toUpperCase();
  return matchesKey(event, key) && event.metaKey === keys.includes("Meta") && event.ctrlKey === keys.includes("Control") && event.altKey === keys.includes("Alt") && (symbol || event.shiftKey === shift);
}
function hasCommandModifier(keys) {
  return /(^|\+)(Meta|Control|Alt)(\+|$)/.test(ariaKeyshortcuts(keys, true));
}

// node_modules/@ui-sdk/core/dist/foundation/focus/tabbable.js
var candidates = [
  "a[href]",
  "area[href]",
  "button",
  "input:not([type='hidden'])",
  "select",
  "textarea",
  "iframe",
  "summary",
  "audio[controls]",
  "video[controls]",
  "[contenteditable]:not([contenteditable='false'])",
  "[tabindex]"
].join(",");
function isTabbable(el) {
  if (!(el instanceof HTMLElement) || el.tabIndex < 0) {
    return false;
  }
  if (el.matches(":disabled") || el.closest("[inert]")) {
    return false;
  }
  const group = el.checked ? [] : radioGroup(el);
  if (group.some((radio) => radio.checked && isTabbable(radio))) {
    return false;
  }
  if (typeof el.checkVisibility === "function") {
    return el.checkVisibility({ visibilityProperty: true });
  }
  return el.getClientRects().length > 0 && getComputedStyle(el).visibility !== "hidden";
}
function radioGroup(el) {
  if (!(el instanceof HTMLInputElement) || el.type !== "radio" || !el.name) {
    return [];
  }
  const scope = el.form ? Array.from(el.form.elements) : Array.from(el.getRootNode().querySelectorAll(`input[name="${CSS.escape(el.name)}"]`));
  return scope.filter((radio) => radio instanceof HTMLInputElement && radio.type === "radio" && radio.name === el.name && radio.form === el.form);
}
function tabbables(root) {
  return Array.from(root.querySelectorAll(candidates)).filter(isTabbable);
}
function composedTabbables(root) {
  const ordered = (scope) => [
    ...scope.filter((entry) => entry.index > 0).sort((a, b) => a.index - b.index),
    ...scope.filter((entry) => entry.index <= 0)
  ].flatMap((entry) => entry.stops);
  const walk = (nodes, scope) => {
    for (const el of nodes) {
      const index = el.hasAttribute("tabindex") ? el.tabIndex : 0;
      if (el.hasAttribute("inert") || el.shadowRoot && index < 0) {
        continue;
      }
      const stops = el.matches(candidates) && !el.shadowRoot?.delegatesFocus && isTabbable(el) ? [el] : [];
      const slotted = el instanceof HTMLSlotElement ? el.assignedElements() : [];
      if (el.shadowRoot || slotted.length) {
        const inner = [];
        walk(el.shadowRoot?.children ?? slotted, inner);
        scope.push({ index, stops: [...stops, ...ordered(inner)] });
      } else {
        scope.push({ index, stops });
        walk(el.children, scope);
      }
    }
  };
  const top = [];
  walk(root.children, top);
  return top.flatMap((entry) => entry.stops);
}
function positiveTabStops(stops, root) {
  const slotted = (el) => {
    for (let node = el;node && node !== root; node = node.parentElement) {
      if (node.assignedSlot) {
        return true;
      }
    }
    return false;
  };
  return stops.filter((el) => el.tabIndex > 0 && !slotted(el)).sort((a, b) => a.tabIndex - b.tabIndex);
}
function nextTabbable(node, skip) {
  const doc = node.ownerDocument ?? document;
  return tabbables(doc.body).find((el) => !el.contains(node) && !skip?.contains(el) && isAfter(node, el));
}

// node_modules/@ui-sdk/core/dist/foundation/kernel/elements.js
function elements(context, slot) {
  const bound = [...context.parts()].filter((part) => part.slot === slot && !!part.el?.isConnected);
  return inDocumentOrder(bound).map(({ el, key, props }) => ({
    el,
    key,
    props
  }));
}

// node_modules/@ui-sdk/core/dist/foundation/kernel/inline-style.js
function css(declarations) {
  let text = "";
  for (const property in declarations) {
    const value = declarations[property];
    if (value !== undefined) {
      text += `${text ? ";" : ""}${property}:${value}`;
    }
  }
  return text;
}

// node_modules/@ui-sdk/core/dist/foundation/platform/layers.js
init_dev_stub();
init_events();

// node_modules/@ui-sdk/core/dist/foundation/platform/scrollbar.js
function onScrollbar(point, box) {
  const { x, y } = point;
  const { borders } = box;
  const inBorders = x >= borders.left && x < box.width - borders.right && y >= borders.top && y < box.height - borders.bottom;
  const inPadding = x >= box.clientLeft && x < box.clientLeft + box.clientWidth && y >= box.clientTop && y < box.clientTop + box.clientHeight;
  return inBorders && !inPadding;
}
function pressedScrollbar(event, target) {
  if (!(target instanceof Element)) {
    return false;
  }
  const doc = target.ownerDocument;
  if (target === doc.documentElement) {
    return event.clientX >= target.clientWidth || event.clientY >= target.clientHeight;
  }
  if (target.clientWidth === 0 && target.clientHeight === 0) {
    return false;
  }
  const rect = target.getBoundingClientRect();
  const style = getComputedStyle(target);
  return onScrollbar({ x: event.clientX - rect.left, y: event.clientY - rect.top }, {
    width: rect.width,
    height: rect.height,
    clientLeft: target.clientLeft,
    clientTop: target.clientTop,
    clientWidth: target.clientWidth,
    clientHeight: target.clientHeight,
    borders: {
      top: parseFloat(style.borderTopWidth) || 0,
      right: parseFloat(style.borderRightWidth) || 0,
      bottom: parseFloat(style.borderBottomWidth) || 0,
      left: parseFloat(style.borderLeftWidth) || 0
    }
  });
}

// node_modules/@ui-sdk/core/dist/foundation/platform/layers.js
var realm = globalThis[/* @__PURE__ */ Symbol.for("ui-sdk.layers@2")] ??= {
  stack: [],
  listening: /* @__PURE__ */ new Map
};
function persistent() {
  return realm.persistent ??= /* @__PURE__ */ new Set;
}
function inPersistentLayer(target) {
  for (const el of persistent()) {
    if (composedContains(el, target)) {
      return true;
    }
  }
  return false;
}
function persistentLayers() {
  return [...persistent()].filter((el) => el.isConnected);
}
function layerCount() {
  return realm.pushed ?? 0;
}
function openedSince(order) {
  return active().some((layer) => (layer.order ?? 0) > order);
}
function active() {
  return realm.stack.filter((layer) => layer.active());
}
function activeLayers() {
  return active();
}
function lastEscape() {
  return realm.escapeAt ?? -Infinity;
}
function insideTree(layer, target, event) {
  return insideTreeAt(layer, composedHops(target), event);
}
function insideTreeAt(layer, hops, event) {
  if (hops.some((hop) => layer.contains(hop, event))) {
    return true;
  }
  return active().some((other) => other.parent === layer && (hops.some((hop) => other.covers?.(hop)) || insideTreeAt(other, hops, event)));
}
function listen(doc, win) {
  let swallowClick = false;
  let touch;
  let pending;
  function plan(event, target, point) {
    const dismissed = [];
    let consume = false;
    if (inPersistentLayer(target)) {
      return { dismissed, consume };
    }
    for (const layer of [...realm.stack].reverse()) {
      if (layer.active()) {
        if (insideTree(layer, target, event)) {
          break;
        }
        if (layer.modal !== false) {
          consume = true;
        }
        dismissed.push(layer);
        if (layer.shield) {
          break;
        }
      } else if (layer.exiting?.()) {
        if (insideTree(layer, target, event)) {
          break;
        }
        if (layer.modal === false) {
          continue;
        }
        if (layer.overBackdrop?.(point.x, point.y)) {
          consume = true;
        }
        break;
      }
    }
    return { dismissed, consume };
  }
  function dismiss(event, target, point) {
    const { dismissed, consume } = plan(event, target, point);
    for (const layer of dismissed) {
      layer.onOutsidePress?.(event);
    }
    return consume;
  }
  const offPointerDown = on(win, "pointerdown", (event) => {
    swallowClick = false;
    const target = event.composedPath()[0];
    if (event.pointerType === "touch") {
      touch = { x: event.clientX, y: event.clientY, target };
      return;
    }
    touch = undefined;
    pending = undefined;
    if (pressedScrollbar(event, target)) {
      return;
    }
    const point = { x: event.clientX, y: event.clientY };
    const { dismissed, consume } = plan(event, target, point);
    if (dismissed[0]?.outsidePress === "click") {
      if (event.button !== 0) {
        return;
      }
      pending = { layer: dismissed[0], target, point };
      if (consume) {
        event.preventDefault();
        swallowClick = true;
      }
      return;
    }
    if (consume) {
      event.preventDefault();
      swallowClick = true;
    }
    for (const layer of dismissed) {
      layer.onOutsidePress?.(event);
    }
  }, { capture: true });
  const offPointerUp = on(win, "pointerup", (event) => {
    const press = pending;
    pending = undefined;
    if (!press || !press.layer.active()) {
      return;
    }
    if (insideTree(press.layer, event.composedPath()[0], event)) {
      return;
    }
    dismiss(event, press.target, press.point);
  }, { capture: true });
  const offClick = on(win, "click", (event) => {
    if (swallowClick && event.detail) {
      swallowClick = false;
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    swallowClick = false;
    if (!touch) {
      return;
    }
    const press = touch;
    touch = undefined;
    if (Math.hypot(event.clientX - press.x, event.clientY - press.y) > 10) {
      return;
    }
    if (dismiss(event, press.target, { x: press.x, y: press.y })) {
      event.preventDefault();
      event.stopPropagation();
    }
  }, { capture: true });
  const offKey = on(doc, "keydown", (event) => escapeTop(doc, event));
  const offBlur = on(win, "blur", (event) => {
    for (const layer of active().reverse()) {
      layer.onBlur?.(event);
    }
  });
  return () => {
    offPointerDown();
    offPointerUp();
    offKey();
    offBlur();
    if (!swallowClick) {
      return offClick();
    }
    const off = () => (offClick(), offNext(), offSwallowed());
    const offNext = on(win, "pointerdown", off, { capture: true });
    const offSwallowed = on(win, "click", off, { capture: true });
  };
}
function layerContains(layer, target) {
  return insideTree(layer, target);
}
function findLayer(target) {
  const hops = composedHops(target);
  return active().reverse().find((layer) => hops.some((hop) => layer.contains(hop)));
}
function markClosed(target) {
  realm.closed = target;
  setTimeout(() => {
    if (realm.closed === target) {
      realm.closed = undefined;
    }
  });
}
function lastClosed() {
  return realm.closed;
}
function report() {
  if (!dev) {
    return;
  }
  emit({
    type: "layers",
    stack: realm.stack.map((layer) => ({
      component: layer.component ?? "popup",
      id: layer.id ?? "",
      modal: layer.modal,
      blocking: !!layer.blocking,
      el: layer.el
    }))
  });
}
function listenIn(doc) {
  const win = doc.defaultView;
  if (!win) {
    return () => {};
  }
  let entry = realm.listening.get(doc);
  if (!entry) {
    realm.listening.set(doc, entry = { layers: 0, stop: listen(doc, win) });
  }
  const current = entry;
  current.layers++;
  return () => {
    if (--current.layers > 0) {
      return;
    }
    realm.listening.delete(doc);
    current.stop();
  };
}
function documentOf(layer) {
  return layer.el?.ownerDocument ?? document;
}
function escapeTop(doc, event, from) {
  if (event.key !== "Escape" || event.defaultPrevented || isComposing(event)) {
    return;
  }
  const top = active().filter((layer) => documentOf(layer) === doc).at(-1);
  if (!top?.onEscape || top.takesEscape?.() === false || from && top !== from) {
    return;
  }
  realm.escapeAt = performance.now();
  top.onEscape(event);
}
function escapeLayer(layer, event) {
  escapeTop(documentOf(layer), event, layer);
}
function pushLayer(layer) {
  realm.pushed = (realm.pushed ?? 0) + 1;
  layer.order = realm.pushed;
  realm.stack.push(layer);
  const stopListening = listenIn(documentOf(layer));
  report();
  let popped = false;
  return () => {
    if (popped) {
      return;
    }
    popped = true;
    const index = realm.stack.indexOf(layer);
    if (index !== -1) {
      realm.stack.splice(index, 1);
    }
    stopListening();
    report();
  };
}

// node_modules/@ui-sdk/core/dist/foundation/number/steps.js
function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

// node_modules/@ui-sdk/core/dist/foundation/platform/anchoring.js
init_sides();
var supported;
function supportsAnchoring() {
  supported ??= typeof CSS !== "undefined" && typeof CSS.supports === "function" && [
    "position-anchor: --a",
    "position-try-fallbacks: flip-y",
    "position-visibility: always"
  ].every((declaration) => CSS.supports(declaration));
  return supported;
}
var fillsLayoutViewport = (viewport) => {
  const root = document.documentElement;
  return !viewport.x && !viewport.y && Math.abs(viewport.width - root.clientWidth) < 1 && Math.abs(viewport.height - root.clientHeight) < 1;
};
function anchorable(anchor, shown, el, style, viewport) {
  if (!supportsAnchoring() || anchor.getRootNode() !== el.getRootNode() || !(shown.width || shown.height) || !fillsLayoutViewport(viewport)) {
    return false;
  }
  const moves = (durations) => durations.split(",").some((duration) => parseFloat(duration) > 0);
  return !moves(style.transitionDuration) && (style.animationName === "none" || !moves(style.animationDuration));
}
function anchorStyles(name, side, align, options, size) {
  const { sideOffset, alignOffset, collisionPadding: padding } = options;
  const vertical = side === "top" || side === "bottom";
  const [start, end] = vertical ? ["left", "right"] : ["top", "bottom"];
  const length = vertical ? size.width : size.height;
  const ideal = align === "start" ? `anchor(${start}) + ${alignOffset}px` : align === "end" ? `anchor(${end}) - ${length + alignOffset}px` : `anchor(center) - ${length / 2 - alignOffset}px`;
  const facing = opposite[side];
  return {
    [facing]: `round(anchor(${side}), 1px)`,
    [side]: "auto",
    [`margin-${facing}`]: `${sideOffset}px`,
    [`margin-${side}`]: `${padding}px`,
    [start]: `round(min(max(${ideal}, min(${padding}px, anchor(${end}))), max(100% - ${length + padding}px, anchor(${start}) - ${length}px)), 1px)`,
    "position-anchor": name,
    "position-try-fallbacks": vertical ? "flip-y" : "flip-x",
    "position-visibility": "always"
  };
}
var names3 = /* @__PURE__ */ new WeakMap;
var named = globalThis[/* @__PURE__ */ Symbol.for("ui-sdk.anchor-names@1")] ??= { count: 0 };
function nameAnchor(anchor) {
  let name = names3.get(anchor);
  if (!name) {
    name = `--ui-anchor-${++named.count}`;
    names3.set(anchor, name);
  }
  const own = anchor.style.getPropertyValue("anchor-name");
  if (!own.split(",").some((part) => part.trim() === name)) {
    const current = getComputedStyle(anchor).getPropertyValue("anchor-name");
    anchor.style.setProperty("anchor-name", current && current !== "none" ? `${current}, ${name}` : name);
  }
  return name;
}
function unnameAnchor(anchor) {
  const name = names3.get(anchor);
  const rest = anchor.style.getPropertyValue("anchor-name").split(",").map((part) => part.trim()).filter((part) => part && part !== name);
  if (rest.length) {
    anchor.style.setProperty("anchor-name", rest.join(", "));
  } else {
    anchor.style.removeProperty("anchor-name");
  }
  if (!anchor.getAttribute("style")) {
    anchor.removeAttribute("style");
  }
}

// node_modules/@ui-sdk/core/dist/foundation/platform/moves.js
var wakers = /* @__PURE__ */ new Map;
var idle = () => {};
var unlisten = idle;
var wakeOutside = (event) => wakers.forEach((popup, wake) => event.target instanceof Node && popup?.contains(event.target) || wake());
var wakeOnChanges = (records) => wakers.forEach((popup, wake) => records.some((record) => record.attributeName != "aria-activedescendant" && !popup?.contains(record.target)) && wake());
function listen2() {
  const listening = new AbortController;
  const options = { capture: true, passive: true, signal: listening.signal };
  const targets = [
    [
      document,
      [
        "scroll",
        "load",
        "input",
        "pointermove",
        "focusin",
        "transitionstart",
        "animationstart"
      ]
    ],
    [window, ["resize"]],
    [window.visualViewport, ["resize", "scroll"]],
    [document.fonts, ["loadingdone"]]
  ];
  for (const [target, types] of targets) {
    for (const type of types) {
      target?.addEventListener(type, wakeOutside, options);
    }
  }
  const changes = new MutationObserver(wakeOnChanges);
  changes.observe(document, {
    subtree: true,
    childList: true,
    attributes: true,
    characterData: true
  });
  return () => {
    listening.abort();
    changes.disconnect();
  };
}
var roots = /* @__PURE__ */ new Map;
function listenIn2(root) {
  const listening = new AbortController;
  const options = { capture: true, passive: true, signal: listening.signal };
  for (const type of ["scroll", "load", "transitionstart", "animationstart"]) {
    root.addEventListener(type, wakeOutside, options);
  }
  const changes = new MutationObserver(wakeOnChanges);
  changes.observe(root, {
    subtree: true,
    childList: true,
    attributes: true,
    characterData: true
  });
  return () => {
    listening.abort();
    changes.disconnect();
  };
}
function shadowRootsAround(node) {
  const found = [];
  for (let at = node;at; ) {
    if (at.nodeType === 11 && "host" in at) {
      found.push(at);
      at = at.host;
    } else {
      at = at.assignedSlot ?? at.parentNode;
    }
  }
  return found;
}
function watchShadowRoots(shadowRoots) {
  const watched = [...shadowRoots];
  for (const root of watched) {
    const entry = roots.get(root) ?? { count: 0, stop: listenIn2(root) };
    entry.count++;
    roots.set(root, entry);
  }
  return () => {
    for (const root of watched.splice(0)) {
      const entry = roots.get(root);
      if (--entry.count) {
        continue;
      }
      entry.stop();
      roots.delete(root);
    }
  };
}
function watchMoves(wake, popup) {
  if (!wakers.size) {
    unlisten = listen2();
  }
  const sizes = typeof ResizeObserver == "function" ? new ResizeObserver(wake) : undefined;
  if (popup) {
    sizes?.observe(popup);
  }
  wakers.set(wake, sizes && popup);
  return () => {
    sizes?.disconnect();
    wakers.delete(wake);
    if (wakers.size) {
      return;
    }
    unlisten();
    unlisten = idle;
  };
}

// node_modules/@ui-sdk/core/dist/foundation/platform/position.js
init_sides();
init_style();
function renderedRect(el) {
  let rendered = el;
  if (!el.getClientRects().length) {
    if (getComputedStyle(el).display !== "contents") {
      return;
    }
    rendered = el.ownerDocument.createRange();
    rendered.selectNodeContents(el);
    if (!rendered.getClientRects().length) {
      return;
    }
  }
  const { x, y, width, height } = rendered.getBoundingClientRect();
  return { x, y, width, height };
}
function anchorRect(anchor) {
  const rect = "getBoundingClientRect" in anchor ? anchor.getBoundingClientRect() : { width: 0, height: 0, ...anchor };
  return {
    x: rect.x,
    y: rect.y,
    width: rect.width,
    height: rect.height,
    left: rect.x,
    top: rect.y,
    right: rect.x + rect.width,
    bottom: rect.y + rect.height
  };
}
var isVertical = (side) => side === "top" || side === "bottom";
function place(anchor, size, side, align, options) {
  const { sideOffset, alignOffset } = options;
  const vertical = side === "top" || side === "bottom";
  let x = 0;
  let y = 0;
  if (side === "bottom") {
    y = anchor.y + anchor.height + sideOffset;
  }
  if (side === "top") {
    y = anchor.y - size.height - sideOffset;
  }
  if (side === "right") {
    x = anchor.x + anchor.width + sideOffset;
  }
  if (side === "left") {
    x = anchor.x - size.width - sideOffset;
  }
  if (vertical) {
    if (align === "start") {
      x = anchor.x + alignOffset;
    }
    if (align === "center") {
      x = anchor.x + anchor.width / 2 - size.width / 2 + alignOffset;
    }
    if (align === "end") {
      x = anchor.x + anchor.width - size.width - alignOffset;
    }
  } else {
    if (align === "start") {
      y = anchor.y + alignOffset;
    }
    if (align === "center") {
      y = anchor.y + anchor.height / 2 - size.height / 2 + alignOffset;
    }
    if (align === "end") {
      y = anchor.y + anchor.height - size.height - alignOffset;
    }
  }
  return { x, y };
}
function overflow(side, point, size, viewport, padding) {
  if (side === "bottom") {
    return point.y + size.height - (viewport.y + viewport.height - padding);
  }
  if (side === "top") {
    return viewport.y + padding - point.y;
  }
  if (side === "right") {
    return point.x + size.width - (viewport.x + viewport.width - padding);
  }
  return viewport.x + padding - point.x;
}
function available(side, anchor, viewport, options) {
  const { sideOffset, collisionPadding: padding } = options;
  const height = side === "bottom" ? viewport.y + viewport.height - padding - (anchor.y + anchor.height + sideOffset) : side === "top" ? anchor.y - sideOffset - padding - viewport.y : viewport.height - padding * 2;
  const width = side === "right" ? viewport.x + viewport.width - padding - (anchor.x + anchor.width + sideOffset) : side === "left" ? anchor.x - sideOffset - padding - viewport.x : viewport.width - padding * 2;
  return { width: Math.max(0, width), height: Math.max(0, height) };
}
var physicalAlign = (side, align, rtl = false) => rtl && isVertical(side) && align !== "center" ? align === "start" ? "end" : "start" : align;
var clamp2 = (value, min, max) => Math.min(Math.max(value, min), Math.max(min, max));
function computePlacement(anchor, size, visible, placement) {
  const viewport = { x: 0, y: 0, ...visible };
  const options = {
    ...placement,
    side: physicalSide(placement.side, placement.rtl)
  };
  const align = physicalAlign(options.side, options.align, options.rtl);
  let side = options.side;
  let point = place(anchor, size, side, align, options);
  const over = overflow(side, point, size, viewport, options.collisionPadding);
  if (over > 0) {
    const other = opposite[side];
    const otherPoint = place(anchor, size, other, align, options);
    if (overflow(other, otherPoint, size, viewport, options.collisionPadding) < over) {
      side = other;
      point = otherPoint;
    }
  }
  const padding = options.collisionPadding;
  const room = available(side, anchor, viewport, options);
  let inside = false;
  if (overflow(side, point, size, viewport, padding) > 0) {
    if ((side === "top" || side === "bottom") && size.height && (anchor.height >= size.height || options.inside)) {
      inside = true;
      point.y = clamp2(clamp2(point.y, viewport.y + padding, viewport.y + viewport.height - size.height - padding), anchor.y, anchor.y + anchor.height - size.height);
      room.height = Math.max(0, viewport.height - padding * 2);
    } else if ((side === "left" || side === "right") && size.width && (anchor.width >= size.width || options.inside)) {
      inside = true;
      point.x = clamp2(clamp2(point.x, viewport.x + padding, viewport.x + viewport.width - size.width - padding), anchor.x, anchor.x + anchor.width - size.width);
      room.width = Math.max(0, viewport.width - padding * 2);
    }
  }
  if (side === "top" || side === "bottom") {
    const x = clamp2(point.x, viewport.x + padding, viewport.x + viewport.width - size.width - padding);
    point.x = x === point.x ? x : clamp2(x, anchor.x - size.width, anchor.x + anchor.width);
  } else {
    const y = clamp2(point.y, viewport.y + padding, viewport.y + viewport.height - size.height - padding);
    point.y = y === point.y ? y : clamp2(y, anchor.y - size.height, anchor.y + anchor.height);
  }
  return {
    ...point,
    side,
    align: options.align,
    available: room,
    inside
  };
}
var stillFrames = 3;
var slowCheck = 500;
var roomVariables = ["--available-height", "--available-width"];
var roomRegistered = false;
function preparePosition() {
  if (roomRegistered) {
    return;
  }
  roomRegistered = true;
  ahead(() => registerUninherited(roomVariables));
}
function createWriter(el) {
  const written = /* @__PURE__ */ new Map;
  const changed = (name, value) => {
    if (written.get(name) === value) {
      return false;
    }
    written.set(name, value);
    return true;
  };
  return {
    style(name, value) {
      if (changed(`style:${name}`, value)) {
        el.style.setProperty(name, value);
      }
    },
    attribute(name, value) {
      if (!changed(name, value)) {
        return;
      }
      if (value === null) {
        el.removeAttribute(name);
      } else {
        el.setAttribute(name, value);
      }
    },
    reset: () => written.clear()
  };
}
function visibleViewport() {
  const visual = window.visualViewport;
  return {
    x: visual?.offsetLeft ?? 0,
    y: visual?.offsetTop ?? 0,
    width: visual?.width ?? document.documentElement.clientWidth,
    height: visual?.height ?? document.documentElement.clientHeight
  };
}
function position(anchorOrGetter, el, optionsOrGetter = {}, onAnchorHidden) {
  const read = () => typeof optionsOrGetter === "function" ? optionsOrGetter() : optionsOrGetter;
  const anchorOf = () => typeof anchorOrGetter === "function" ? anchorOrGetter() : anchorOrGetter;
  const resolve = (options) => ({
    side: options.side ?? "bottom",
    align: options.align ?? "start",
    sideOffset: Number(options.sideOffset ?? 4),
    alignOffset: Number(options.alignOffset ?? 0),
    collisionPadding: Number(options.collisionPadding ?? 8)
  });
  registerUninherited(roomVariables);
  Object.assign(el.style, {
    position: "fixed",
    inset: "auto",
    margin: "0",
    left: "0",
    top: "0"
  });
  const popup = createWriter(el);
  const style = getComputedStyle(el);
  let arrowWriter;
  let last = "";
  let insideAt = "";
  let placed = false;
  let renderedAnchor;
  let unwatched = false;
  let stopped = false;
  let watchedRoots = [];
  let unwatchRoots = () => {};
  let decided = false;
  let anchoring;
  let anchoredAt = { left: "0", top: "0" };
  let lastAnchorBox;
  const anchoredStyles = /* @__PURE__ */ new Set;
  function unanchor(at = { left: "0", top: "0" }) {
    if (anchoring) {
      unnameAnchor(anchoring.anchor);
    }
    anchoring = undefined;
    for (const name of anchoredStyles) {
      popup.style(name, "");
    }
    anchoredStyles.clear();
    last = "";
    popup.style("inset", "auto");
    popup.style("margin", "0");
    popup.style("left", at.left);
    popup.style("top", at.top);
  }
  function update() {
    if (stopped) {
      return false;
    }
    const options = read();
    const resolved = resolve(options);
    const arrowPadding = Number(options.arrowPadding ?? 6);
    const anchor = anchorOf();
    if (!anchor) {
      return false;
    }
    const node = "nodeType" in anchor ? anchor : undefined;
    const shown = node && renderedRect(node);
    if (node && placed && (!node.isConnected || !shown)) {
      if (anchoring) {
        unanchor(anchoredAt);
      }
      if (node.isConnected && renderedAnchor === node) {
        renderedAnchor = undefined;
        onAnchorHidden?.();
      }
      return false;
    }
    renderedAnchor = shown ? node : undefined;
    const around = node ? shadowRootsAround(node) : [];
    if (around.length !== watchedRoots.length || around.some((root, index) => root !== watchedRoots[index])) {
      unwatchRoots();
      watchedRoots = around;
      unwatchRoots = watchShadowRoots(around);
    }
    unwatched = !node && "getBoundingClientRect" in anchor;
    const viewport = visibleViewport();
    if (anchoring && (node !== anchoring.anchor || !fillsLayoutViewport(viewport))) {
      unanchor();
    }
    if (!decided) {
      decided = true;
      if (node && shown && anchorable(node, shown, el, style, viewport)) {
        anchoring = { anchor: node, name: nameAnchor(node) };
      } else {
        for (const name of leftoverStyles) {
          if (el.style.getPropertyValue(name)) {
            el.style.removeProperty(name);
          }
        }
      }
    } else if (anchoring) {
      nameAnchor(anchoring.anchor);
    }
    const first = !placed;
    const settles = first && entering.has(el);
    const transition = el.style.transition;
    if (first && !settles) {
      el.style.transition = "none";
    }
    const a = anchorRect(shown ?? anchor);
    const offsets = { width: el.offsetWidth, height: el.offsetHeight };
    const arrow = arrowOf(options);
    const arrowSize = arrow ? { width: arrow.offsetWidth, height: arrow.offsetHeight } : undefined;
    const surroundings = `${a.x},${a.y},${a.width},${a.height},${viewport.x},${viewport.y},${viewport.width},${viewport.height},${resolved.side},${resolved.align},${resolved.sideOffset},${resolved.alignOffset},${resolved.collisionPadding}`;
    const key = `${surroundings},${offsets.width},${offsets.height},${arrowSize?.width ?? ""},${arrowSize?.height ?? ""},${arrowPadding}`;
    if (key === last && (!arrow || arrow === arrowWriter?.el)) {
      return false;
    }
    last = key;
    const inner = {
      left: el.clientLeft,
      top: el.clientTop,
      width: el.clientWidth,
      height: el.clientHeight
    };
    const rtl = style.direction === "rtl";
    const exact = exactSize(style, offsets);
    if (anchoring) {
      const side = physicalSide(resolved.side, rtl);
      const styles = anchorStyles(anchoring.name, side, physicalAlign(side, resolved.align, rtl), resolved, exact);
      for (const [name, value] of Object.entries(styles)) {
        anchoredStyles.add(name);
        popup.style(name, value);
      }
    }
    const box = untransformed(el.getBoundingClientRect(), exact, style);
    const { scale } = box;
    const size = {
      width: exact.width * scale.x,
      height: exact.height * scale.y
    };
    const placement = {
      ...resolved,
      inside: insideAt === surroundings,
      sideOffset: resolved.sideOffset * (isVertical(resolved.side) ? scale.y : scale.x),
      alignOffset: resolved.alignOffset * (isVertical(resolved.side) ? scale.x : scale.y),
      rtl
    };
    const anchorBox = { x: a.x, y: a.y, width: a.width, height: a.height };
    const result = computePlacement(anchorBox, size, viewport, placement);
    insideAt = result.inside ? surroundings : "";
    const previous = lastAnchorBox;
    lastAnchorBox = anchorBox;
    const near = (point) => Math.abs(box.x - point.x) <= 1 && Math.abs(box.y - point.y) <= 1;
    if (anchoring) {
      const caughtUp = near(result);
      const behind = !caughtUp && !!previous && near(computePlacement(previous, size, viewport, placement));
      if (!caughtUp && !behind) {
        unanchor();
        if (!settles) {
          el.style.transition = transition;
        }
        return update();
      }
      if (behind) {
        last = "";
      }
      anchoredAt = {
        left: `${parseFloat(style.left) + parseFloat(style.marginLeft)}px`,
        top: `${parseFloat(style.top) + parseFloat(style.marginTop)}px`
      };
    } else {
      const origin = {
        x: box.x - (parseFloat(style.left) || 0) * scale.x,
        y: box.y - (parseFloat(style.top) || 0) * scale.y
      };
      const ratio = el.ownerDocument.defaultView?.devicePixelRatio || 1;
      const snap = (value) => Math.round(value * ratio) / ratio;
      popup.style("left", `${snap((result.x - origin.x) / scale.x)}px`);
      popup.style("top", `${snap((result.y - origin.y) / scale.y)}px`);
    }
    const across = isVertical(result.side) ? scale.x : scale.y;
    if (first) {
      placed = true;
      if (!settles) {
        style.left;
        el.style.transition = transition;
      }
    }
    popup.attribute("data-side", result.side);
    popup.attribute("data-align", result.align);
    popup.style("--available-height", `${result.available.height / scale.y}px`);
    popup.style("--available-width", `${result.available.width / scale.x}px`);
    popup.style("--anchor-width", `${a.width / scale.x}px`);
    popup.style("--anchor-height", `${a.height / scale.y}px`);
    const [originX, originY] = transformOrigin(result.side, result.align, rtl, a, size, result);
    popup.style("--transform-origin", `${Math.round(originX / scale.x)}px ${Math.round(originY / scale.y)}px`);
    const paddingBox = {
      x: result.x + inner.left * scale.x,
      y: result.y + inner.top * scale.y,
      width: inner.width * scale.x,
      height: inner.height * scale.y
    };
    const edge = arrowOffset(a, paddingBox, result.side, arrowPadding * across);
    popup.style("--arrow-offset", `${Math.round(edge / across)}px`);
    if (arrow && arrowSize) {
      const box2 = { ...paddingBox, ...size };
      const length = {
        width: arrowSize.width * scale.x,
        height: arrowSize.height * scale.y
      };
      const placed2 = computeArrow(a, box2, length, result.side, arrowPadding * across);
      const offset = Math.round(placed2.offset / across);
      if (arrowWriter?.el !== arrow) {
        arrowWriter = { el: arrow, write: createWriter(arrow) };
      }
      const { write } = arrowWriter;
      write.style("position", "absolute");
      write.style("left", isVertical(result.side) ? `${offset}px` : "");
      write.style("top", isVertical(result.side) ? "" : `${offset}px`);
      write.attribute("data-side", result.side);
      write.attribute("data-align", result.align);
      write.attribute("data-arrow-clamped", placed2.clamped ? "" : null);
    }
    return true;
  }
  let frame = 0;
  let still = 0;
  function loop() {
    frame = 0;
    still = update() ? 0 : still + 1;
    if (still < stillFrames || unwatched) {
      frame = requestAnimationFrame(loop);
    }
  }
  function wake() {
    still = 0;
    frame ||= requestAnimationFrame(loop);
  }
  const unwatch = watchMoves(wake, el);
  const slow = setInterval(() => frame || update() && wake(), slowCheck);
  update();
  wake();
  const stop = () => {
    cancelAnimationFrame(frame);
    clearInterval(slow);
    unwatch();
    unwatchRoots();
    watchedRoots = [];
    stopped = true;
  };
  const initial = read();
  let asked = optionsKey(initial);
  let askedArrow = arrowOf(initial);
  function follow() {
    const options = read();
    const next = optionsKey(options);
    const arrow = arrowOf(options);
    if (next === asked && arrow === askedArrow) {
      return;
    }
    asked = next;
    askedArrow = arrow;
    wake();
  }
  return Object.assign(stop, {
    follow,
    place() {
      placed = false;
      last = "";
      popup.reset();
      arrowWriter?.write.reset();
      update();
    }
  });
}
var leftoverStyles = [
  "position-anchor",
  "position-try-fallbacks",
  "position-visibility"
];
var arrowOf = (options) => typeof options.arrow === "function" ? options.arrow() : options.arrow;
var optionsKey = (options) => [
  options.side,
  options.align,
  options.sideOffset,
  options.alignOffset,
  options.collisionPadding,
  options.arrowPadding
].join();
function exactSize(style, offsets) {
  const px = (name) => parseFloat(style.getPropertyValue(name)) || 0;
  const edges = (start, end) => style.boxSizing === "border-box" ? 0 : px(`padding-${start}`) + px(`padding-${end}`) + px(`border-${start}-width`) + px(`border-${end}-width`);
  const width = parseFloat(style.width) + edges("left", "right");
  const height = parseFloat(style.height) + edges("top", "bottom");
  const exact = {
    width: Math.abs(width - offsets.width) < 1,
    height: Math.abs(height - offsets.height) < 1
  };
  return {
    width: exact.width ? width : offsets.width,
    height: exact.height ? height : offsets.height,
    exact
  };
}
var angle = (value) => {
  const number = parseFloat(value) || 0;
  if (value.endsWith("turn")) {
    return number * 2 * Math.PI;
  }
  if (value.endsWith("grad")) {
    return number * Math.PI / 200;
  }
  if (value.endsWith("rad")) {
    return number;
  }
  return number * Math.PI / 180;
};
var remainingScale = (shown, whole, exact = false) => whole > 0.01 && Math.abs(shown - whole) >= (exact ? 0.05 : 1) ? shown / whole : 1;
function untransformed(rect, size, style) {
  const hasTranslate = !!style.translate && style.translate !== "none";
  const hasRotate = !!style.rotate && style.rotate !== "none";
  const hasScale = !!style.scale && style.scale !== "none";
  const hasTransform = !!style.transform && style.transform !== "none";
  if (!hasTranslate && !hasRotate && !hasScale && !hasTransform) {
    return {
      x: rect.x,
      y: rect.y,
      scale: {
        x: remainingScale(rect.width, size.width, size.exact?.width),
        y: remainingScale(rect.height, size.height, size.exact?.height)
      }
    };
  }
  const [originX = 0, originY = 0] = style.transformOrigin.split(" ").map((part) => parseFloat(part) || 0);
  const length = (part, whole) => !part ? 0 : part.endsWith("%") ? parseFloat(part) / 100 * whole : parseFloat(part) || 0;
  const moves = hasTranslate ? style.translate.split(" ") : [];
  const moveX = length(moves[0], size.width);
  const moveY = length(moves[1], size.height);
  const turn = hasRotate ? style.rotate.split(" ") : [];
  const named = { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }[turn[0]];
  const [kx, ky, kz] = named ?? (turn.length === 4 ? turn.slice(0, 3).map(parseFloat) : [0, 0, 1]);
  const axis = Math.hypot(kx, ky, kz) || 1;
  const [ux, uy, uz] = [kx / axis, ky / axis, kz / axis];
  const radians = turn.length ? angle(turn[turn.length - 1]) : 0;
  const [cos, sin] = [Math.cos(radians), Math.sin(radians)];
  const r = [
    cos + (1 - cos) * ux * ux,
    (1 - cos) * ux * uy - sin * uz,
    (1 - cos) * ux * uy + sin * uz,
    cos + (1 - cos) * uy * uy
  ];
  const [scaleX = 1, scaleY = scaleX] = hasScale ? style.scale.split(" ").map(parseFloat) : [];
  const matrix = hasTransform ? /^matrix(3d)?\((.*)\)$/.exec(style.transform) : null;
  const m = matrix?.[2].split(",").map(parseFloat) ?? [];
  const [a, b, c, d, e, f, p, q, w] = !matrix ? [1, 0, 0, 1, 0, 0, 0, 0, 1] : matrix[1] ? [m[0], m[1], m[4], m[5], m[12], m[13], m[3], m[7], m[15]] : [...m, 0, 0, 1];
  const corner = (x, y) => {
    const [dx, dy] = [x - originX, y - originY];
    const depth = p * dx + q * dy + w || 1;
    const tx = scaleX * (a * dx + c * dy + e) / depth;
    const ty = scaleY * (b * dx + d * dy + f) / depth;
    return [
      originX + moveX + r[0] * tx + r[1] * ty,
      originY + moveY + r[2] * tx + r[3] * ty
    ];
  };
  const corners = [
    corner(0, 0),
    corner(size.width, 0),
    corner(0, size.height),
    corner(size.width, size.height)
  ];
  const xs = corners.map(([x]) => x);
  const ys = corners.map(([, y]) => y);
  const left = Math.min(...xs);
  const top = Math.min(...ys);
  const scale = {
    x: remainingScale(rect.width, Math.max(...xs) - left, size.exact?.width),
    y: remainingScale(rect.height, Math.max(...ys) - top, size.exact?.height)
  };
  return { x: rect.x - scale.x * left, y: rect.y - scale.y * top, scale };
}
function computeArrow(anchor, popup, arrow, side, padding) {
  const vertical = side === "top" || side === "bottom";
  const length = vertical ? arrow.width : arrow.height;
  const center = vertical ? anchor.x + anchor.width / 2 - popup.x : anchor.y + anchor.height / 2 - popup.y;
  const ideal = center - length / 2;
  const max = (vertical ? popup.width : popup.height) - length - padding;
  const offset = Math.max(padding, Math.min(ideal, max));
  return { offset: Math.round(offset), clamped: Math.abs(offset - ideal) > 0.5 };
}
function arrowOffset(anchor, box, side, padding) {
  const vertical = side === "top" || side === "bottom";
  const center = vertical ? anchor.x + anchor.width / 2 - box.x : anchor.y + anchor.height / 2 - box.y;
  const length = vertical ? box.width : box.height;
  return Math.round(Math.min(Math.max(center, padding), Math.max(padding, length - padding)));
}
function transformOrigin(side, align, rtl, a, size, point) {
  if (side === "top" || side === "bottom") {
    const start = rtl ? a.right - point.x : a.left - point.x;
    const end = rtl ? a.left - point.x : a.right - point.x;
    const x = align === "center" ? a.left + a.width / 2 - point.x : align === "start" ? start : end;
    return [x, side === "bottom" ? 0 : size.height];
  }
  const y = align === "center" ? a.top + a.height / 2 - point.y : align === "start" ? a.top - point.y : a.bottom - point.y;
  return [side === "right" ? 0 : size.width, y];
}

// node_modules/@ui-sdk/core/dist/foundation/popups/popup.js
init_events();

// node_modules/@ui-sdk/core/dist/foundation/popups/modal.js
init_events();
init_env();
init_style();
var shared = globalThis[/* @__PURE__ */ Symbol.for("ui-sdk.modal@2")] ??= {
  holders: /* @__PURE__ */ new WeakMap,
  thaw: /* @__PURE__ */ new WeakMap,
  inert: /* @__PURE__ */ new WeakMap
};
function lockScroll(doc = document, modal) {
  const token = {};
  let tokens = shared.holders.get(doc);
  if (!tokens) {
    shared.holders.set(doc, tokens = /* @__PURE__ */ new Set);
  }
  if (!tokens.size) {
    shared.thaw.set(doc, freezeScroller(doc));
  }
  tokens.add(token);
  const unguard = modal && isIOS() ? guardTouch(modal) : undefined;
  return () => {
    if (!tokens.delete(token)) {
      return;
    }
    unguard?.();
    if (tokens.size) {
      return;
    }
    shared.thaw.get(doc)?.();
    shared.thaw.delete(doc);
  };
}
function scrollLockStyles({
  scrollbar,
  gutter,
  padding
}) {
  const styles = {
    overflow: "hidden",
    "scroll-behavior": "auto"
  };
  if (scrollbar > 0) {
    if (gutter) {
      styles["scrollbar-gutter"] = "stable";
    } else {
      styles["padding-right"] = `${padding + scrollbar}px`;
    }
  }
  return styles;
}
function freezeScroller(doc) {
  const { scroller, gutter, padding } = early2.get(doc) ?? measureScroller(doc);
  const styles = scrollLockStyles({
    scrollbar: gutter,
    gutter: typeof CSS !== "undefined" && CSS.supports("scrollbar-gutter", "stable"),
    padding
  });
  const restores = Object.entries(styles).map(([name, value]) => setStyle(scroller, name, value));
  if (gutter > 0) {
    restores.push(setStyle(doc.documentElement, "--scrollbar-width", `${gutter}px`));
  }
  return () => restores.forEach((restore) => restore());
}
var early2 = /* @__PURE__ */ new WeakMap;
function measureScroller(doc) {
  const view = doc.defaultView ?? window;
  const scroller = documentScroller(doc, view);
  const computed = view.getComputedStyle(scroller);
  return {
    scroller,
    gutter: gutterWidth(scroller, doc, view, computed),
    padding: parseFloat(computed.paddingRight) || 0
  };
}
function documentScroller(doc, view) {
  const { body, documentElement: root } = doc;
  if (!body || view.getComputedStyle(root).overflowY === "visible") {
    return root;
  }
  return /auto|scroll/.test(view.getComputedStyle(body).overflowY) ? body : root;
}
function gutterWidth(scroller, doc, view, computed) {
  if (scroller === doc.documentElement) {
    return view.innerWidth - scroller.clientWidth;
  }
  const borders = (parseFloat(computed.borderLeftWidth) || 0) + (parseFloat(computed.borderRightWidth) || 0);
  return scroller.offsetWidth - scroller.clientWidth - borders;
}
function canScroll(el, view) {
  const style = view.getComputedStyle(el);
  const vertical = /auto|scroll/.test(style.overflowY) && el.scrollHeight > el.clientHeight;
  const horizontal = /auto|scroll/.test(style.overflowX) && el.scrollWidth > el.clientWidth;
  return vertical || horizontal;
}
function insideScroller(el, view) {
  const { body, documentElement } = el.ownerDocument;
  for (let node = el;node && node !== body && node !== documentElement; node = node.parentElement) {
    if (canScroll(node, view)) {
      return true;
    }
  }
  return false;
}
function touchOwner(start) {
  if (start.fingers > 1 || start.zoomed) {
    return "browser";
  }
  if (start.scroller || start.slider || start.selecting) {
    return "element";
  }
  return "page";
}
var guardRule = "@layer ui-sdk { [data-scroll-guard], [data-scroll-guard] * { overscroll-behavior: contain } }";
var tapSlop = 8;
function guardTouch(modal) {
  const doc = modal.ownerDocument;
  const view = doc.defaultView ?? window;
  writeStyle(doc, "ui-sdk-scroll-guard", guardRule);
  const marked = !modal.hasAttribute("data-scroll-guard");
  if (marked) {
    modal.setAttribute("data-scroll-guard", "");
  }
  let owner = "browser";
  let start = { x: 0, y: 0 };
  let stopped = false;
  let tap = true;
  const offStart = on(doc, "touchstart", (event) => {
    const target = event.target instanceof Element ? event.target : null;
    const touch = event.touches[0];
    start = { x: touch?.clientX ?? 0, y: touch?.clientY ?? 0 };
    stopped = false;
    tap = true;
    owner = touchOwner({
      fingers: event.touches.length,
      zoomed: (view.visualViewport?.scale ?? 1) !== 1,
      scroller: !!target && insideScroller(target, view),
      slider: !!target?.closest('input[type="range"]'),
      selecting: doc.getSelection()?.type === "Range"
    });
  }, { capture: true, passive: true });
  const offMove = on(doc, "touchmove", (event) => {
    const touch = event.touches[0];
    if (!touch || Math.hypot(touch.clientX - start.x, touch.clientY - start.y) > tapSlop) {
      tap = false;
    }
    if (owner === "page" && event.cancelable) {
      event.preventDefault();
      stopped = true;
    }
  }, { passive: false });
  const offEnd = on(doc, "touchend", (event) => {
    const target = event.target;
    if (event.defaultPrevented || !stopped || !tap || !event.cancelable || !(target instanceof view.Element)) {
      return;
    }
    event.preventDefault();
    target.closest("input, textarea, select, [contenteditable]")?.focus();
    if (target instanceof view.HTMLElement) {
      target.click();
    } else {
      target.dispatchEvent(new view.MouseEvent("click", {
        bubbles: true,
        cancelable: true,
        composed: true
      }));
    }
  }, { passive: false });
  return () => {
    offStart();
    offMove();
    offEnd();
    if (marked) {
      modal.removeAttribute("data-scroll-guard");
    }
  };
}
var liveRegions = '[aria-live]:not([aria-live="off"]):not([data-slot="carousel-content"]),[role="status"],[role="alert"],[role="log"],output';
function parentOf2(node) {
  const parent = node.parentNode;
  return parent instanceof ShadowRoot ? parent.host : parent;
}
function applyInert(keep) {
  const doc = keep[0]?.ownerDocument ?? document;
  const all = [
    ...keep,
    ...Array.from(doc.querySelectorAll(liveRegions)),
    ...persistentLayers()
  ];
  const targets = all.filter((el) => !all.some((other) => other !== el && other.contains(el)));
  const keepSet = /* @__PURE__ */ new Set;
  for (const el of targets) {
    for (let node = el;node; node = parentOf2(node)) {
      keepSet.add(node);
    }
  }
  const changed = [];
  for (const el of targets) {
    for (let node = el;node && node !== doc.body; node = parentOf2(node)) {
      for (const sibling of Array.from(node.parentNode?.children ?? [])) {
        if (keepSet.has(sibling) || !(sibling instanceof HTMLElement)) {
          continue;
        }
        const count = shared.inert.get(sibling) ?? (sibling.inert ? Infinity : 0);
        if (count === 0) {
          sibling.inert = true;
        }
        if (count !== Infinity) {
          shared.inert.set(sibling, count + 1);
        }
        changed.push(sibling);
      }
    }
  }
  return () => {
    for (const el of changed) {
      const count = shared.inert.get(el);
      if (count === undefined) {
        continue;
      }
      if (count <= 1) {
        el.inert = false;
        shared.inert.delete(el);
      } else {
        shared.inert.set(el, count - 1);
      }
    }
  };
}
function inertOutside(keep) {
  let current = keep;
  let release = applyInert(current);
  let done = false;
  const swap = (next) => {
    const previous = release;
    current = next;
    release = applyInert(next);
    previous();
  };
  return Object.assign(() => {
    if (done) {
      return;
    }
    done = true;
    release();
  }, {
    keep(el) {
      if (done) {
        return () => {};
      }
      swap([...current, el]);
      return () => {
        if (!done) {
          swap(current.filter((node) => node !== el));
        }
      };
    }
  });
}

// node_modules/@ui-sdk/core/dist/foundation/popups/popup.js
init_env();
init_style();

// node_modules/@ui-sdk/core/dist/foundation/popups/popup-behavior.js
var plain = {
  tab: "close",
  blur: "always",
  outsidePress: "pointerdown",
  shield: false,
  keepTrigger: true,
  focusOnMount: false,
  dismissOnFocusLoss: true,
  closeWatcher: false,
  blocking: false,
  movesFocus: true
};
var trapOrFlow = (modal) => modal.trapFocus ? "trap" : "flow";
var popupPresets = {
  menu: plain,
  select: plain,
  combobox: { ...plain, tab: "native" },
  popover: { ...plain, tab: trapOrFlow, blur: "iframe" },
  dialog: {
    ...plain,
    tab: trapOrFlow,
    blur: "never",
    outsidePress: "click",
    shield: true,
    keepTrigger: false,
    focusOnMount: true,
    dismissOnFocusLoss: false,
    closeWatcher: true,
    blocking: (modal) => modal.inertAndLock
  },
  tooltip: { ...plain, tab: "native", movesFocus: false },
  hoverCard: { ...plain, tab: "flow" },
  navigationMenu: { ...plain, tab: "flow", blur: "never" }
};
function resolveBehavior(preset, overrides) {
  const behavior = { ...popupPresets[preset] };
  for (const key of Object.keys(plain)) {
    const value = overrides[key];
    if (value !== undefined) {
      Object.assign(behavior, { [key]: value });
    }
  }
  return behavior;
}

// node_modules/@ui-sdk/core/dist/foundation/popups/popup-elements.js
var registry = () => globalThis[/* @__PURE__ */ Symbol.for("ui-sdk.popup-elements@1")] ??= /* @__PURE__ */ new WeakMap;
function registerPopupElement(el) {
  const elements = registry();
  elements.set(el, (elements.get(el) ?? 0) + 1);
  let done = false;
  return () => {
    if (done) {
      return;
    }
    done = true;
    const count = (elements.get(el) ?? 1) - 1;
    if (count > 0) {
      elements.set(el, count);
    } else {
      elements.delete(el);
    }
  };
}
function inPopupElement(target) {
  const elements = registry();
  for (let node = target;node; node = node.parentNode ?? node.host ?? null) {
    if (elements.has(node)) {
      return true;
    }
  }
  return false;
}
function ownsEvent(el, event, same = `[data-slot="${el.getAttribute("data-slot")}"]`) {
  return event.target.closest(same) === el;
}

// node_modules/@ui-sdk/core/dist/foundation/popups/frame-guards.js
init_events();
var hidden = "position:fixed;width:1px;height:1px;opacity:0;pointer-events:none;outline:none";
function guardFrames(popup, trapping) {
  const doc = popup.ownerDocument;
  let frame;
  let guards = [];
  const remove = () => {
    guards.forEach((guard2) => guard2.remove());
    guards = [];
    frame = undefined;
  };
  const guard = () => {
    const el = doc.createElement("span");
    el.tabIndex = 0;
    el.setAttribute("aria-hidden", "true");
    el.style.cssText = hidden;
    return el;
  };
  const watch = () => {
    const active = doc.activeElement;
    if (guards.length || !trapping() || !(active instanceof HTMLIFrameElement) || !popup.contains(active)) {
      return;
    }
    frame = active;
    guards = [guard(), guard()];
    active.before(guards[0]);
    active.after(guards[1]);
  };
  const later = () => {
    watch();
    setTimeout(watch);
  };
  const offBlur = on(doc.defaultView ?? window, "blur", later);
  const offFocusOut = on(doc, "focusout", later);
  const offFocus = on(doc, "focusin", (event) => {
    const side = guards.indexOf(event.target);
    const from = frame;
    remove();
    if (side < 0 || !from) {
      return;
    }
    const stops = tabbables(popup);
    const step = side === 0 ? -1 : 1;
    const next = stops.at((stops.indexOf(from) + step) % stops.length);
    (next ?? popup).focus({ preventScroll: true });
  });
  return () => {
    offBlur();
    offFocusOut();
    offFocus();
    remove();
  };
}

// node_modules/@ui-sdk/core/dist/foundation/popups/popup.js
init_presence();
function modalTriple(modal) {
  return {
    consumeOutsidePress: modal === true || modal === "pointer",
    trapFocus: modal === true || modal === "trap-focus",
    inertAndLock: modal === true
  };
}
var openerBySource = {
  mouse: "pointer",
  pen: "pointer",
  touch: "touch",
  keyboard: "keyboard",
  virtual: "keyboard",
  programmatic: "imperative",
  agent: "imperative"
};
var openerOf = (event) => event ? openerBySource[sourceOf(event)] : "imperative";
var looking = /* @__PURE__ */ new Set;
function initialFocusPlan(opener) {
  if (opener === "initial" || opener === "hover") {
    return "none";
  }
  if (opener === "touch") {
    return "popup";
  }
  return "auto";
}
function outsidePressFocus(press) {
  if (press.focusable && !press.consumed) {
    return false;
  }
  return press.type === "pointerdown" ? "later" : true;
}
var selectableTypes = /* @__PURE__ */ new Set([
  "text",
  "search",
  "url",
  "tel",
  "email",
  "password"
]);
function selectFilled(el) {
  if (el.localName === "input" && selectableTypes.has(el.type) && el.value && el.getAttribute("aria-expanded") !== "true") {
    el.select();
  }
}
function firstUsable(candidates, usable2) {
  for (const candidate of candidates) {
    const value = candidate();
    if (value && usable2(value)) {
      return value;
    }
  }
}
function deriveOpen(context, keys, derive) {
  deriveFromOptions(context, keys, (synced, state) => ("open" in synced) && synced.open !== state.open ? derive(!!synced.open, state) : undefined);
}
function popupTriggerAttrs(state, id, haspopup, key = "", first) {
  const active = state.trigger == null || state.trigger === key;
  const open = state.open && active;
  const named = (state.trigger ?? first ?? key) === key;
  return {
    id: named ? `${id}-trigger` : undefined,
    "aria-haspopup": haspopup,
    "aria-expanded": String(open),
    "aria-controls": active && state.mounted ? `${id}-content` : undefined,
    ...openAttrs(open)
  };
}
function popupContentAttrs(state, id) {
  return {
    id: `${id}-content`,
    tabindex: "-1",
    hidden: state.mounted ? undefined : "",
    ...openAttrs(state.open)
  };
}
var focusableSelector = "a[href],button,input,select,textarea,summary,[tabindex],[contenteditable]";
function resolveTarget(target, root) {
  if (typeof target === "function") {
    return target() ?? undefined;
  }
  if (typeof target === "string") {
    return root.querySelector(target) ?? undefined;
  }
  return target;
}
function usable(el) {
  return el.isConnected && !el.closest("[inert]");
}
function readCaret(selection) {
  const range = selection.getRangeAt(0).cloneRange();
  const backward = !range.collapsed && selection.anchorNode === range.endContainer && selection.anchorOffset === range.endOffset;
  return { range, backward };
}
function focusIsLost() {
  const active = activeElement();
  return !active || active === active.ownerDocument.body || !usable(active) || active.checkVisibility?.() === false;
}
function outsideBox(point, rect) {
  return point.x < rect.left || point.x > rect.right || point.y < rect.top || point.y > rect.bottom;
}
function focusedFrom(el) {
  return el.getRootNode().activeElement;
}
var resets = () => globalThis[/* @__PURE__ */ Symbol.for("ui-sdk.popover-reset@2")] ??= /* @__PURE__ */ new WeakMap;
function resetPopoverStyles(doc, selectors) {
  let reset = resets().get(doc);
  if (!reset) {
    resets().set(doc, reset = { selectors: /* @__PURE__ */ new Set, css: "" });
  }
  const known = reset.selectors;
  if (!selectors.every((selector) => known.has(selector))) {
    selectors.forEach((selector) => known.add(selector));
    reset.css = `@layer ui-sdk { :where(${[...known].map((selector) => `${selector}[popover]`).join(", ")}) { inset: auto; width: auto; height: auto; max-width: none; max-height: none; margin: 0; padding: 0; border: 0; overflow: visible; color: inherit; background: none } }`;
  }
  if (reset.css) {
    writeStyle(doc, "ui-sdk-popover-reset", reset.css);
  }
}
var prepared = /* @__PURE__ */ new WeakSet;
function prepareReset(selectors) {
  if (!isBrowser || prepared.has(selectors)) {
    return;
  }
  prepared.add(selectors);
  ahead(() => {
    resetPopoverStyles(document, selectors);
    enforceHidden(document);
  });
}
function watchClose(close) {
  const Watcher = globalThis.CloseWatcher;
  if (!Watcher || !/Android/.test(navigator.userAgent)) {
    return;
  }
  let watcher;
  try {
    watcher = new Watcher;
  } catch {
    return;
  }
  watcher.addEventListener("close", (event) => {
    if (performance.now() - lastEscape() < 100) {
      return;
    }
    close(event);
  });
  return () => watcher?.destroy();
}
var layerParts = /* @__PURE__ */ new WeakMap;
var freezing = /* @__PURE__ */ new WeakSet;
var showsAgain = /* @__PURE__ */ new WeakMap;
function above(layer, modal) {
  for (let up = layer;up; up = up.parent) {
    if (up === modal || freezing.has(up) && (up.order ?? 0) > (modal.order ?? 0)) {
      return true;
    }
  }
  return false;
}
function createPopupLayer(options) {
  const behavior = resolveBehavior(options.preset, options);
  const tabMode = () => typeof behavior.tab === "function" ? behavior.tab(options.modal()) : behavior.tab;
  const { store } = options;
  let bound;
  let shown;
  let layer;
  let closedByPress = false;
  let stopExit;
  let releaseInert;
  let releaseWatcher;
  let opener = store.get().open ? "initial" : "imperative";
  let focusPending = behavior.focusOnMount && store.get().open;
  let enterPending = false;
  let openedOnPress = false;
  let openedByKey = false;
  let returnMode = true;
  let quiet = false;
  let before;
  let tabbing = false;
  let caret;
  let openedWithoutTrigger = store.get().open;
  let upstream = () => {
    return;
  };
  let path = [];
  const returnTrigger = options.returnTrigger ?? options.trigger;
  let place;
  let checkPlacement;
  let remodal;
  let observer;
  const complete = (open, closed) => options.onOpenChangeComplete?.(open, closed);
  const mountedAs = (open) => open || !!shown?.el && isBrowser;
  deriveOpen({ store }, ["mounted"], (open) => mountedAs(open) === open ? { mounted: open } : undefined);
  function openedFrom(focused) {
    before = focused;
    const selection = focused?.isContentEditable ? focused.ownerDocument.getSelection() : null;
    caret = selection?.rangeCount && focused.contains(selection.anchorNode) ? readCaret(selection) : undefined;
    const openerLayer = before && findLayer(before);
    const openerTarget = openerLayer ? undefined : lastClosed();
    upstream = openerLayer?.returnTarget ?? (() => openerTarget);
  }
  let wasOpen = store.get().open;
  store.subscribe(() => {
    const { open } = store.get();
    if (open === wasOpen) {
      return;
    }
    wasOpen = open;
    if (open) {
      observer?.(true);
      options.onOpenChange?.(true);
      stopExit?.();
      stopExit = undefined;
      if (shown) {
        for (const part of [shown.el, shown.backdrop]) {
          if (part) {
            writeOpen(part, true);
          }
        }
      }
      const from2 = options.trigger();
      quiet = opener === "imperative" && !!from2 && looking.has(from2);
      focusPending = !quiet;
      enterPending = true;
      returnMode = true;
      const active2 = isBrowser ? activeElement() : null;
      openedFrom(active2 && active2 !== active2.ownerDocument.body ? active2 : undefined);
      const trigger2 = returnTrigger();
      openedWithoutTrigger = opener === "imperative" || openedByKey && !!before && !findLayer(before) && !lastClosed() && !(trigger2 && composedContains(trigger2, before));
      const exiting2 = !!shown;
      store.set({ mounted: true });
      if (bound) {
        if (exiting2) {
          hide();
        }
        show();
      } else if (!isBrowser) {
        enterPending = false;
        complete(true);
      }
      return;
    }
    const mode = behavior.movesFocus && !quiet && returnMode;
    returnMode = true;
    focusPending = false;
    enterPending = false;
    opener = "imperative";
    openedByKey = false;
    const closed = observer?.(false);
    closedByPress = closed?.reason === "outside-press";
    const el = shown?.el;
    if (layer) {
      markClosed(returnTarget());
    }
    const from = upstream;
    const range = caret;
    caret = undefined;
    if (!el || !isBrowser) {
      options.onOpenChange?.(false, closed);
      store.set({ mounted: false });
      complete(false, closed);
      return;
    }
    const active = activeElement();
    const trigger = options.trigger();
    const hadFocus = !active || active === el.ownerDocument.body || composedContains(el, active) || !!layer && layerContains(layer, active) && !(trigger && composedContains(trigger, active));
    options.onOpenChange?.(false, closed);
    bound?.config.onClose?.();
    const order = layerCount();
    const setting = options.finalFocus?.() ?? "trigger";
    const exiting = [el, ...shown?.backdrop ? [shown.backdrop] : []];
    exiting.forEach((target) => writeOpen(target, false));
    let ended = false;
    const stop = animateOutTogether(exiting, () => {
      ended = true;
      stopExit = undefined;
      store.set({ mounted: false });
      hide();
      complete(false, closed);
    });
    if (!ended) {
      stopExit = stop;
    }
    releaseInert?.();
    releaseInert = undefined;
    releaseWatcher?.();
    releaseWatcher = undefined;
    if (!mode || !hadFocus) {
      return;
    }
    if (mode === true) {
      returnFocus(el, from, false, range, setting);
      const target = activeElement();
      setTimeout(() => {
        if (target && !target.isConnected && focusIsLost() && !openedSince(order)) {
          returnFocus(el, from, false, undefined, setting);
        }
      });
      return;
    }
    if (mode === "unless-moved") {
      queueMicrotask(() => {
        const now = activeElement();
        const moved = !!now && now !== el.ownerDocument.body && !composedContains(el, now);
        if (!moved && !openedSince(order)) {
          returnFocus(el, from, false, range, setting);
        }
      });
      return;
    }
    const settle = () => {
      off();
      clearTimeout(fallback);
      setTimeout(() => {
        const active2 = activeElement();
        if (!active2 || active2 === el.ownerDocument.body) {
          returnFocus(el, from, false, range, setting);
        }
      });
    };
    const off = on(window, "pointerup", settle, { capture: true });
    const fallback = setTimeout(settle, 1000);
  });
  function returnChain(el, take, from = upstream, strict = false) {
    const inherited = () => from(take, strict);
    const nearby = () => neighbour(el, strict);
    return openedWithoutTrigger ? [() => before, inherited, returnTrigger, nearby, options.trigger] : [returnTrigger, () => before, inherited, nearby, options.trigger];
  }
  let resolving = false;
  function returnTarget(take = usable, strict = false) {
    if (resolving) {
      return;
    }
    resolving = true;
    try {
      return firstUsable(returnChain(shown?.el, take, upstream, strict), take);
    } finally {
      resolving = false;
    }
  }
  function neighbour(el, strict = false) {
    const trigger = path[0]?.node;
    if (trigger?.isConnected && !el?.contains(trigger)) {
      for (const node of [
        ...path.slice(1).map((step2) => step2.node),
        trigger.ownerDocument.body
      ]) {
        const list = tabbables(node).filter((candidate) => !el?.contains(candidate));
        const found = list.find((candidate) => isAfter(trigger, candidate) && !trigger.contains(candidate)) ?? list.filter((candidate) => isAfter(candidate, trigger)).pop();
        if (found) {
          return found;
        }
      }
      return;
    }
    const index = path.findIndex((step2, i) => !step2.node.isConnected && path[i + 1]?.node.isConnected);
    if (index === -1) {
      return;
    }
    const step = path[index];
    const next = step.next?.deref();
    const previous = step.previous?.deref();
    const parent = path[index + 1].node;
    const inPlace = (sibling) => !!sibling?.isConnected && sibling.parentNode === parent;
    const closed = inPlace(next) ? next.previousElementSibling === (step.previous ? previous : null) : !step.next && (step.previous ? inPlace(previous) && !previous.nextElementSibling : !parent.firstElementChild);
    if (strict && !closed) {
      return;
    }
    const from = (node, candidate) => node.contains(candidate) || isAfter(node, candidate);
    const after = inPlace(next) ? (candidate) => from(next, candidate) : inPlace(previous) ? (candidate) => isAfter(previous, candidate) && !previous.contains(candidate) : (candidate) => from(parent, candidate);
    for (const { node } of path.slice(index + 1)) {
      const list = tabbables(node).filter((candidate) => !el?.contains(candidate));
      const prior = inPlace(previous) ? list.filter((candidate) => !from(previous, candidate) || previous.contains(candidate)).pop() : undefined;
      const found = list.find(after) ?? prior ?? list[0];
      if (found) {
        return found;
      }
    }
  }
  function returnFocus(el, from, strict = false, range, setting = options.finalFocus?.() ?? "trigger") {
    if (setting === "none") {
      return;
    }
    const take = (target) => {
      if (!usable(target) || el.contains(target)) {
        return false;
      }
      const selection = target.ownerDocument.getSelection();
      const kept = range && target === before ? selection?.rangeCount && target.contains(selection.anchorNode) ? readCaret(selection) : range : undefined;
      restoreFocus(target);
      if (activeElement() !== target) {
        return false;
      }
      if (kept && target.contains(kept.range.startContainer)) {
        const { startContainer, startOffset, endContainer, endOffset } = kept.range;
        if (kept.backward) {
          selection?.setBaseAndExtent(endContainer, endOffset, startContainer, startOffset);
        } else {
          selection?.setBaseAndExtent(startContainer, startOffset, endContainer, endOffset);
        }
      }
      return true;
    };
    const chain = returnChain(el, take, from, strict);
    if (setting !== "trigger") {
      chain.unshift(() => resolveTarget(setting, el.ownerDocument));
    }
    firstUsable(chain, take);
  }
  function initialFocus(resolve, chosen) {
    if (!focusPending || !shown || !store.get().open || !behavior.movesFocus) {
      return;
    }
    focusPending = false;
    const planned = initialFocusPlan(opener);
    const plan = opener === "initial" && behavior.focusOnMount || planned === "popup" && chosen?.() ? "auto" : planned;
    if (plan === "none") {
      return;
    }
    const run = () => {
      if (!shown || !store.get().open) {
        return;
      }
      const target = plan === "popup" ? shown.el : resolve?.();
      if (!target) {
        return;
      }
      moveFocus(target);
      if (!shown || !store.get().open) {
        return;
      }
      const active = activeElement();
      if (!active || !composedContains(target, active) && !composedContains(shown.el, active)) {
        moveFocus(shown.el);
        return;
      }
      selectFilled(target);
    };
    if (openedOnPress) {
      requestAnimationFrame(() => {
        const active = activeElement();
        if (!shown || !active || !composedContains(shown.el, active)) {
          run();
        }
      });
    } else {
      run();
    }
  }
  function attach(el, config, binding) {
    const cleanups = [];
    const trigger = options.trigger();
    const host = config.host?.() ?? el;
    if (opener === "initial" && !before) {
      const active = activeElement();
      openedFrom(active && active !== active.ownerDocument.body && !composedContains(el, active) ? active : undefined);
    }
    el.removeAttribute("hidden");
    host.removeAttribute("hidden");
    const backdrop = shown?.backdrop;
    if (backdrop) {
      const stop = showBackdrop(backdrop, config.inline);
      cleanups.push(() => {
        stop();
        hideBackdrop(backdrop);
      });
    }
    if (!config.inline) {
      host.setAttribute("popover", "manual");
      try {
        host.showPopover();
      } catch {}
    }
    if (binding) {
      entering.add(el);
    }
    if (config.position && options.position) {
      const placement = options.position(() => config.anchor?.() ?? options.trigger(), el, config.position, () => options.close("anchor-hidden", { focus: false }));
      place = placement.place;
      checkPlacement = placement.follow;
      cleanups.push(placement, () => place = checkPlacement = undefined);
      if (config.rendered) {
        cleanups.push(config.rendered(placement.follow));
      }
    }
    if (!config.inline && !supportsTopLayer() && !host.style.zIndex) {
      host.style.zIndex = "2147483000";
    }
    cleanups.push(animateIn(el, enterPending ? () => {
      enterPending = false;
      complete(true);
    } : undefined));
    trackInput();
    let modal = quiet ? modalTriple(false) : options.modal();
    const blur = behavior.blur;
    const persistent = options.persistent?.() ?? [];
    const pressedBackdrop = (target, event) => target === el && !!event && ("clientX" in event) && outsideBox({ x: event.clientX, y: event.clientY }, el.getBoundingClientRect());
    const returnsTo = returnTrigger() ?? (!trigger && before?.isConnected ? before : undefined);
    if (returnsTo || !trigger) {
      path = [];
    }
    for (let node = returnsTo ?? null;node && node !== el.ownerDocument.body; node = node.parentElement) {
      const { nextElementSibling: next, previousElementSibling: previous } = node;
      path.push({
        node,
        next: next && new WeakRef(next),
        previous: previous && new WeakRef(previous)
      });
    }
    const own = {
      parent: options.parent?.() ?? (trigger && findLayer(trigger)),
      active: () => store.get().open,
      exiting: () => !store.get().open && store.get().mounted,
      modal: modal.consumeOutsidePress,
      blocking: typeof behavior.blocking === "function" ? behavior.blocking(modal) : behavior.blocking,
      outsidePress: behavior.outsidePress,
      shield: behavior.shield,
      component: options.owner?.component,
      id: options.owner?.id,
      el,
      covers: (target) => host.contains(target),
      contains: (target, event) => el.contains(target) && !pressedBackdrop(target, event) || persistent.some((node) => node.contains(target)) || (options.contains ? options.contains(target, event) : !!options.trigger()?.contains(target)),
      overBackdrop: (x, y) => closedByPress && !!shown?.backdrop && !outsideBox({ x, y }, shown.backdrop.getBoundingClientRect()) && outsideBox({ x, y }, el.getBoundingClientRect()),
      returnTarget,
      onOutsidePress: (event) => {
        const target = event.composedPath()[0];
        options.close("outside-press", {
          event,
          focus: outsidePressFocus({
            type: event.type,
            focusable: !!target?.closest?.(focusableSelector),
            consumed: modal.consumeOutsidePress
          })
        });
      },
      takesEscape: options.takesEscape,
      onEscape: (event) => {
        event.preventDefault();
        if (options.onEscape) {
          options.onEscape(event);
        } else {
          options.close("escape-key", { event, focus: true });
        }
      },
      onBlur: blur === "never" ? undefined : blur === "always" ? (event) => options.close("window-blur", { event, focus: false }) : (event) => setTimeout(() => {
        const active = focusedFrom(el) ?? el.ownerDocument.activeElement;
        if (active?.tagName === "IFRAME" && !el.contains(active)) {
          options.close("focus-out", { event, focus: false });
        }
      })
    };
    layer = own;
    layerParts.set(own, [el, ...backdrop ? [backdrop] : []]);
    cleanups.push(pushLayer(own));
    showsAgain.set(own, {
      inside: (outer) => outer.contains(el) || !!trigger && outer.contains(trigger),
      again: () => {
        const focused = activeElement();
        hide();
        for (const part of [host, backdrop]) {
          try {
            part?.hidePopover();
          } catch {}
        }
        show();
        if (focused && focused !== activeElement()) {
          focused.focus({ preventScroll: true });
        }
      }
    });
    if (modal.inertAndLock) {
      freezing.add(own);
    }
    for (const onShow of [options.onShow, config.onShow]) {
      const cleanup = onShow?.(own);
      if (cleanup) {
        cleanups.push(cleanup);
      }
    }
    let releaseLock;
    let releaseOwnInert;
    let pendingFreeze;
    const freezePage = () => {
      const keep = [
        el,
        ...shown?.backdrop ? [shown.backdrop] : [],
        ...persistent
      ];
      if (trigger && behavior.keepTrigger) {
        keep.push(trigger);
      }
      for (const layer2 of activeLayers()) {
        if (layer2 !== own && above(layer2, own)) {
          keep.push(...layerParts.get(layer2) ?? []);
        }
      }
      releaseLock = lockScroll(el.ownerDocument, el);
      const inert = inertOutside(keep);
      own.keep = inert.keep;
      releaseInert = releaseOwnInert = inert;
    };
    const thawPage = () => {
      pendingFreeze?.();
      releaseOwnInert?.();
      releaseLock?.();
      if (releaseInert === releaseOwnInert) {
        releaseInert = undefined;
      }
      releaseOwnInert = releaseLock = own.keep = undefined;
    };
    if (modal.inertAndLock) {
      pendingFreeze = afterPaint(() => {
        pendingFreeze = undefined;
        if (!store.get().open) {
          return;
        }
        const focused = activeElement();
        freezePage();
        if (tabMode() === "trap" && focused && !usable(focused)) {
          focusPending = true;
          initialFocus(config.initialFocus, config.chosenFocus);
        }
      });
    }
    remodal = () => {
      const next = quiet ? modalTriple(false) : options.modal();
      own.modal = next.consumeOutsidePress;
      own.blocking = typeof behavior.blocking === "function" ? behavior.blocking(next) : behavior.blocking;
      if (next.inertAndLock) {
        freezing.add(own);
      } else {
        freezing.delete(own);
      }
      if (next.inertAndLock && !modal.inertAndLock && store.get().open) {
        freezePage();
      } else if (!next.inertAndLock && modal.inertAndLock) {
        thawPage();
      }
      modal = next;
    };
    cleanups.push(thawPage, () => remodal = undefined);
    const beneath = new Set(activeLayers());
    for (let up = own.parent;up; up = up.parent) {
      beneath.add(up);
    }
    beneath.delete(own);
    for (const layer2 of beneath) {
      if (layer2.keep && above(own, layer2)) {
        for (const part of [el, ...backdrop ? [backdrop] : []]) {
          cleanups.push(layer2.keep(part));
        }
      }
    }
    if (tabMode() === "flow" && behavior.dismissOnFocusLoss) {
      let press;
      cleanups.push(on(el.ownerDocument, "mousedown", (event) => {
        press = event;
        tabbing = false;
        setTimeout(() => {
          if (press === event) {
            press = undefined;
          }
        });
      }, { capture: true }), on(el.ownerDocument, "focusin", (event) => {
        tabbing = false;
        const target = focusedFrom(el) ?? event.target;
        if (!store.get().open || layerContains(own, target)) {
          return;
        }
        if (press && own.contains(target, press)) {
          return;
        }
        options.close("focus-out", { event, focus: false });
      }), on(el, "focusout", (event) => {
        if (!tabbing || event.relatedTarget) {
          return;
        }
        setTimeout(() => {
          const now = activeElement(el.ownerDocument);
          if (store.get().open && !(now && layerContains(own, now))) {
            options.close("focus-out", { event, focus: false });
          }
        });
      }));
    }
    cleanups.push(guardFrames(el, () => tabMode() === "trap"));
    if (behavior.closeWatcher) {
      const stop = watchClose((event) => options.close("back", { event, focus: true }));
      if (stop) {
        releaseWatcher = stop;
        cleanups.push(() => {
          stop();
          if (releaseWatcher === stop) {
            releaseWatcher = undefined;
          }
        });
      }
    }
    const onSubmit = (event) => {
      const form = event.target;
      const submitter = event.submitter;
      const method = submitter?.getAttribute("formmethod") ?? form.getAttribute("method");
      if (method?.toLowerCase() !== "dialog" || findLayer(form) !== own) {
        return;
      }
      event.preventDefault();
      options.close("close-press", {
        event,
        focus: true,
        returnValue: submitter?.value || undefined
      });
    };
    el.addEventListener("submit", onSubmit);
    cleanups.push(() => el.removeEventListener("submit", onSubmit));
    if (store.get().open && !focusPending && tabMode() === "trap" && focusIsLost()) {
      focusPending = true;
    }
    for (const other of activeLayers()) {
      const shows = showsAgain.get(other);
      if (other !== own && shows?.inside(el)) {
        shows.again();
      }
    }
    queueMicrotask(() => initialFocus(config.initialFocus, config.chosenFocus));
    return () => {
      cleanups.forEach((cleanup) => cleanup());
      if (layer === own) {
        layer = undefined;
      }
      if (!store.get().mounted && !config.inline) {
        try {
          host.hidePopover();
        } catch {}
      }
    };
  }
  function show(binding = false) {
    if (!bound || shown) {
      return;
    }
    const { el, config } = bound;
    shown = { el, cleanup: () => {}, backdrop: config.backdrop?.() };
    shown.cleanup = attach(el, config, binding);
  }
  function showBackdrop(backdrop, inline = false) {
    backdrop.removeAttribute("hidden");
    if (inline) {
      return animateIn(backdrop);
    }
    backdrop.setAttribute("popover", "manual");
    try {
      backdrop.showPopover();
    } catch {}
    if (!supportsTopLayer() && !backdrop.style.zIndex) {
      backdrop.style.zIndex = "2147483000";
    }
    return animateIn(backdrop);
  }
  function hideBackdrop(backdrop) {
    if (!store.get().mounted) {
      try {
        backdrop.hidePopover();
      } catch {}
    }
  }
  function hide() {
    if (!shown) {
      return;
    }
    const { cleanup } = shown;
    shown = undefined;
    cleanup();
  }
  function keydown(event) {
    tabbing = event.key === "Tab";
    if (event.key === "Escape" && layer) {
      return escapeLayer(layer, event);
    }
    const popup = shown?.el;
    if (event.key !== "Tab" || !popup) {
      return;
    }
    const mode = tabMode();
    if (mode === "native") {
      return;
    }
    if (mode === "close") {
      return options.close("focus-out", { event, focus: false });
    }
    const list = tabbables(popup);
    const stops = composedTabbables(popup);
    const first = stops[0];
    const last = stops.at(-1);
    const active = activeElement();
    const atStart = !first || active === first || active === popup;
    const atEnd = !last || active === last;
    const ahead2 = mode === "trap" ? positiveTabStops(list, popup) : [];
    if (ahead2.length) {
      const order = [...ahead2, ...list.filter((el) => !ahead2.includes(el))];
      const index = order.indexOf(active);
      const next = active === popup ? order.at(event.shiftKey ? -1 : 0) : order.at((index + (event.shiftKey ? -1 : 1)) % order.length);
      const crossing = ahead2.includes(active) || !!next && ahead2.includes(next);
      const shadow = active?.shadowRoot;
      const entersShadow = !event.shiftKey && !!shadow && tabbables(shadow).length > 0;
      if (active !== popup && (index < 0 || !crossing || entersShadow)) {
        return;
      }
      event.preventDefault();
      next?.focus({ preventScroll: true });
      return;
    }
    if (mode === "trap") {
      if (event.shiftKey ? atStart : atEnd) {
        event.preventDefault();
        ((event.shiftKey ? last : first) ?? popup).focus({
          preventScroll: true
        });
        return;
      }
      const index = list.indexOf(active);
      const next = index < 0 ? undefined : list[index + (event.shiftKey ? -1 : 1)];
      const group = next && !next.checked ? radioGroup(next) : [];
      if (group.some((radio) => radio.checked) && !group.includes(active)) {
        event.preventDefault();
        next?.focus({ preventScroll: true });
        return;
      }
      setTimeout(() => {
        const now = activeElement(popup.ownerDocument);
        if (shown?.el === popup && !(now && (composedContains(popup, now) || !!layer && layerContains(layer, now)))) {
          ((event.shiftKey ? last : first) ?? popup).focus({
            preventScroll: true
          });
        }
      });
      return;
    }
    const trigger = options.trigger() ?? (before?.isConnected ? before : undefined);
    if (!trigger) {
      return;
    }
    if (event.shiftKey && atStart) {
      event.preventDefault();
      trigger.focus({ preventScroll: true });
    } else if (!event.shiftKey && atEnd) {
      const next = nextTabbable(trigger, popup);
      if (!next) {
        return;
      }
      event.preventDefault();
      next.focus();
    }
  }
  return {
    bind(el, config = {}) {
      let cancelled = false;
      const unregister = registerPopupElement(el);
      const start = () => {
        bound = { el, config };
        if (store.get().mounted) {
          if (shown && shown.el !== el) {
            hide();
          }
          show(true);
        }
      };
      if (el.isConnected) {
        start();
      } else {
        queueMicrotask(() => {
          if (!cancelled && el.isConnected) {
            start();
          }
        });
      }
      return () => {
        cancelled = true;
        const setting = options.finalFocus?.() ?? "trigger";
        unregister();
        if (bound?.el !== el) {
          return;
        }
        bound = undefined;
        if (shown?.el === el) {
          const active = activeElement();
          const held = store.get().open && behavior.movesFocus && !quiet && (!active || active === el.ownerDocument.body || composedContains(el, active));
          const from = upstream;
          hide();
          if (held) {
            const range = caret;
            caret = undefined;
            queueMicrotask(() => {
              if (!bound && !el.isConnected && focusIsLost()) {
                returnFocus(el, from, true, range, setting);
              }
            });
          }
        }
      };
    },
    keydown,
    triggerKeydown(event) {
      const popup = shown?.el;
      if (event.key !== "Tab" || event.shiftKey || !popup || !store.get().open) {
        return;
      }
      if (tabMode() !== "flow") {
        return;
      }
      event.preventDefault();
      (composedTabbables(popup)[0] ?? popup).focus({ preventScroll: true });
    },
    opening(by, event) {
      opener = by;
      openedOnPress = event?.type === "pointerdown";
      openedByKey = event?.type === "keydown";
    },
    opener: () => opener,
    observe(listener) {
      observer = listener;
    },
    requestClose: (reason, event) => options.close(reason, { event, focus: true }),
    returnFocus(mode) {
      returnMode = mode;
    },
    initialFocus,
    place: () => place?.(),
    checkPlacement: () => checkPlacement?.(),
    updateModal: () => remodal?.(),
    layer: () => layer,
    element: () => shown?.el,
    mountedAs,
    backdrop(backdrop) {
      if (!shown || shown.backdrop === backdrop) {
        return () => {};
      }
      const { el } = shown;
      const host = bound?.config.host?.() ?? el;
      const inline = !!bound?.config.inline;
      shown.backdrop = backdrop;
      const stop = showBackdrop(backdrop, inline);
      const active = activeElement();
      if (!inline) {
        try {
          host.hidePopover();
          host.showPopover();
        } catch {}
      }
      if (active && active !== activeElement()) {
        active.focus({ preventScroll: true });
      }
      const release = layer?.keep?.(backdrop);
      return () => {
        release?.();
        stop();
        if (shown?.backdrop === backdrop) {
          shown.backdrop = undefined;
        }
        hideBackdrop(backdrop);
      };
    }
  };
}

// node_modules/@ui-sdk/core/dist/foundation/kernel/action.js
var DEFAULT_PENDING_ANNOUNCEMENT = "Loading";
var PENDING_ANNOUNCE_DELAY = 1000;
var popupResults = /* @__PURE__ */ new WeakSet;
var popupResult = (promise) => (popupResults.add(promise), promise);
var isPromise = (value) => !!value && typeof value.then === "function" && !popupResults.has(value);
function announcePending(context, isPending) {
  const say = () => {
    const text = context.options().pendingAnnouncement ?? DEFAULT_PENDING_ANNOUNCEMENT;
    Promise.resolve().then(() => (init_announce(), {})).then(({}) => wasPending && announce(text), () => {});
  };
  let timer;
  let wasPending = false;
  const unsubscribe = context.store.subscribe(() => {
    const pending = isPending();
    if (pending === wasPending) {
      return;
    }
    wasPending = pending;
    clearTimeout(timer);
    if (pending) {
      timer = setTimeout(say, PENDING_ANNOUNCE_DELAY);
    }
  });
  context.onDestroy(() => {
    wasPending = false;
    clearTimeout(timer);
    unsubscribe();
  });
}

// node_modules/@ui-sdk/core/dist/foundation/popups/popup-steps.js
function unopened(reason, event) {
  return popupResult(Promise.resolve({
    reason,
    source: changeSource(reason, event)
  }));
}
function createOpenSteps(config) {
  const { popup, store, rules = {} } = config;
  const imperative = "imperative";
  const triggerPress = "trigger-press";
  let pending;
  let requested;
  let openAnchor;
  popup.observe((open) => {
    const closed = open ? undefined : requested ?? { reason: imperative, source: "programmatic" };
    requested = undefined;
    if (!closed) {
      return;
    }
    pending?.resolve(closed);
    pending = undefined;
    return closed;
  });
  config.onDestroy(() => {
    pending?.resolve({ reason: "unmount", source: "programmatic" });
    pending = undefined;
  });
  function result(signal) {
    if (!pending) {
      let resolve;
      const promise = popupResult(new Promise((done) => resolve = done));
      pending = { promise, resolve };
    }
    if (signal && !signal.aborted) {
      const abort = () => popup.requestClose("imperative");
      signal.addEventListener("abort", abort, { once: true });
      pending.promise.then(() => signal.removeEventListener("abort", abort));
    }
    return pending.promise;
  }
  let changingTo;
  const change = (open, details) => {
    const before = changingTo;
    changingTo = open;
    try {
      return config.change(open, details);
    } finally {
      changingTo = before;
    }
  };
  function show(request = {}, openReason) {
    return attempt(request, openReason).result;
  }
  function attempt(request, openReason) {
    const { event, signal } = request;
    if (signal?.aborted) {
      return { opened: false, result: unopened(imperative) };
    }
    const payloadReason = request.reason ?? (event ? triggerPress : imperative);
    const reason = openReason ?? payloadReason;
    const settled = { ...request, reason, payloadReason };
    let opened = false;
    const open = (by = request.by ?? "imperative") => {
      openAnchor = request.anchor;
      const restorePayload = config.payload?.opening(request.trigger, request.payload, {
        reason: payloadReason,
        event
      });
      popup.opening(by, event);
      opened = change(true, { reason, event });
      if (!opened) {
        restorePayload?.();
      }
      return opened;
    };
    if (store.get().open) {
      if (popup.opener() === "hover" && request.by !== "hover") {
        popup.opening(request.by ?? "imperative", event);
      }
      if (request.trigger === undefined && config.payload?.reopening(request, { reason: payloadReason }) && request.anchor) {
        openAnchor = request.anchor;
      }
      rules.reopen?.(settled, open);
      return { opened, result: result(signal) };
    }
    if (rules.open) {
      rules.open(settled, open);
    } else {
      open();
    }
    return {
      opened,
      result: opened ? result(signal) : unopened(reason, event)
    };
  }
  function hide(request = {}) {
    if (!store.get().open) {
      return false;
    }
    const { event, returnValue } = request;
    const reason = request.reason ?? imperative;
    if (config.dismissal && !config.dismissal.allows(reason, event)) {
      return false;
    }
    let closed = false;
    const close = () => {
      requested = { reason, source: changeSource(reason, event), returnValue };
      popup.returnFocus(request.focus ?? config.returnFocus ?? true);
      const changed = change(false, {
        reason,
        event,
        ...returnValue !== undefined && { returnValue }
      });
      if (!changed) {
        popup.returnFocus(true);
        requested = undefined;
      }
      closed = changed;
      return changed;
    };
    if (rules.close) {
      rules.close({ ...request, reason }, close);
    } else {
      close();
    }
    return closed;
  }
  function takeOver({
    trigger,
    payload,
    anchor,
    reason,
    event
  }) {
    openAnchor = anchor;
    config.payload?.handOver(trigger, payload, { reason, event });
  }
  const showFor = (reason, event) => attempt({ reason: imperative, event }, reason).opened;
  return {
    api: {
      isOpen: () => store.get().open,
      setOpen: (open, { reason, event } = {}) => open !== (changingTo ?? store.get().open) && (open ? showFor(reason, event) : hide({ reason, event })),
      open: (options = {}) => show({ ...options, reason: options.reason ?? imperative }),
      close: ({
        reason,
        event,
        returnValue
      } = {}) => hide({ reason, event, returnValue }),
      toggle: ({ reason, event } = {}) => store.get().open ? hide({ reason, event }) : showFor(reason, event)
    },
    show,
    attempt,
    hide,
    takeOver,
    result,
    anchor: () => openAnchor
  };
}

// node_modules/@ui-sdk/core/dist/foundation/popups/create-popup.js
function createPopup(primitiveContext, config) {
  const context = primitiveContext;
  const { store, element, options } = context;
  const { preset } = config;
  const contentSlot = config.slot ?? "content";
  const triggerSlot = config.trigger ?? "trigger";
  const change = createChange(context);
  const contentProps = (key) => key !== undefined && context.props(contentSlot, key) || elements(context, contentSlot)[0]?.props || context.props(contentSlot) || {};
  const triggerElement = () => {
    if (rules?.trigger) {
      return rules.trigger();
    }
    const key = store.get().trigger;
    return key !== null && element(triggerSlot, key) || element(triggerSlot);
  };
  let goneAtOpen = null;
  let onlyTrigger;
  const openedFrom = () => {
    const key = store.get().trigger;
    if (rules?.trigger || key === null || key === goneAtOpen) {
      return triggerElement();
    }
    const only = onlyTrigger ?? elements(context, triggerSlot).length <= 1;
    return element(triggerSlot, key) ?? (only ? element(triggerSlot) : undefined);
  };
  let wasOpen = store.get().open;
  store.subscribe(() => {
    const { open, trigger } = store.get();
    if (open === wasOpen) {
      return;
    }
    wasOpen = open;
    if (!open) {
      return;
    }
    goneAtOpen = trigger !== null && !element(triggerSlot, trigger) ? trigger : null;
    onlyTrigger = elements(context, triggerSlot).length <= 1;
  });
  function nextTrigger(except) {
    for (const part of context.parts()) {
      if (part.slot === triggerSlot && part.key !== except && part.el?.isConnected) {
        return part.key;
      }
    }
  }
  const core = {
    label: context.label,
    role: config.role ?? preset.role,
    store,
    options,
    onOptions: context.onOptions,
    onDestroy: context.onDestroy,
    element,
    parts: context.parts,
    preset,
    get popup() {
      return popup;
    },
    get control() {
      return control;
    },
    triggerElement,
    triggerSlot,
    nextTrigger,
    firstTrigger() {
      for (const part of context.parts()) {
        if (part.slot === triggerSlot) {
          return nextTrigger() ?? part.key;
        }
      }
    },
    triggerDisabled: (key) => !!context.props(triggerSlot, key)?.disabled,
    contentProps
  };
  const rules = core.rules = config.rules?.(core);
  const dismissal = preset.dismissal?.(options, rules);
  const presentation = preset.presentation?.(core, dismissal);
  const press = preset.press?.(core);
  const group = preset.group?.(core);
  const hover = preset.hover?.(core, group);
  const focus = preset.focus?.(core);
  const triggerName = preset.triggerName?.(core);
  preset.resetStyles?.prepare(context.label, contentSlot);
  preset.placement?.prepare();
  function modalOf(arriving, state) {
    if (preset.modal === undefined) {
      return;
    }
    return {
      modal: arriving.modal ?? (state.presentation === "sheet" ? true : preset.modal)
    };
  }
  function updateModal() {
    const patch = modalOf(options(), store.get());
    if (patch) {
      store.set(patch);
    }
  }
  function dismiss(reason, details) {
    if (rules?.dismiss) {
      rules.dismiss(reason, details);
    } else {
      control.hide({ reason, ...details });
    }
  }
  const popup = createPopupLayer({
    ...config.behavior,
    preset: preset.behavior,
    position: preset.placement?.position,
    owner: { component: context.label, id: context.id },
    store,
    trigger: triggerElement,
    returnTrigger: openedFrom,
    contains: (target, event) => rules?.contains ? rules.contains(target, event) : !!triggerElement()?.contains(target) || !!press?.contains(target, event),
    close: dismiss,
    modal: () => rules?.modal?.() ?? modalTriple(store.get().modal),
    parent: () => rules?.parent?.(),
    persistent: () => rules?.persistent?.() ?? [],
    finalFocus: () => contentProps().finalFocus,
    takesEscape: rules?.takesEscape,
    onEscape: (event) => rules?.onEscape ? rules.onEscape(event) : dismiss("escape-key", { event, focus: true }),
    onShow: (layer) => rules?.onShow?.(layer),
    onOpenChange(open, closed) {
      rules?.onOpenChange?.(open, closed);
      group?.change(open);
      if (open) {
        presentation?.open();
        updateModal();
        return;
      }
      hover?.clear();
      focus?.clear();
    },
    onOpenChangeComplete(open, closed) {
      rules?.onOpenChangeComplete?.(open, closed);
      options().onOpenChangeComplete?.(open);
    }
  });
  const control = createOpenSteps({
    dismissal,
    popup,
    store,
    payload: preset.payload?.(store, (payload, details) => change("payload", payload, details)),
    change: (open, details) => change("open", open, { ...details, ...rules?.details?.() }),
    onDestroy: context.onDestroy,
    get returnFocus() {
      return rules?.returnFocus;
    },
    rules: {
      open(request, open) {
        hover?.clear();
        group?.opening(request.event);
        if (rules?.open) {
          rules.open(request, open);
        } else {
          open();
        }
      },
      reopen(request) {
        hover?.clear();
        if (rules?.reopen) {
          return rules.reopen(request);
        }
        const { trigger, payload, payloadReason, event } = request;
        if (trigger !== undefined && trigger !== store.get().trigger) {
          control.takeOver({ trigger, payload, reason: payloadReason, event });
        }
      },
      close: (request, close) => rules?.close ? rules.close(request, close) : close()
    }
  });
  updateModal();
  deriveFromOptions(context, ["modal"], (synced, state, arriving) => modalOf(arriving, { ...state, ...synced }));
  let modalShown = store.get().modal;
  store.subscribe(() => {
    const { modal } = store.get();
    if (modal === modalShown) {
      return;
    }
    modalShown = modal;
    popup.updateModal();
  });
  const features = {
    dismissal,
    presentation,
    press,
    group,
    hover,
    focus,
    triggerName,
    rules
  };
  const controller = {
    ...control.api,
    getPayload: () => store.get().payload,
    focus: () => triggerElement()?.focus()
  };
  return {
    ...controller,
    internal: Object.assign(core, features)
  };
}
function popupState(options) {
  const open = options.open ?? options.defaultOpen ?? false;
  const state = {
    open,
    mounted: open,
    trigger: null,
    payload: undefined,
    titled: null,
    described: false,
    modal: false,
    presentation: "popover"
  };
  return state;
}

// node_modules/@ui-sdk/core/dist/foundation/popups/popup-slots.js
init_dev_stub();

// node_modules/@ui-sdk/core/dist/foundation/text/name-check-stub.js
function nameFrom(_el, _names) {
  return () => {};
}
function checkName(_el, _part, _from) {}

// node_modules/@ui-sdk/core/dist/foundation/kernel/bound-keys.js
init_after_bind();
var queued2 = /* @__PURE__ */ new WeakMap;
function later(store, edit) {
  const waiting = queued2.get(store);
  if (waiting) {
    return void waiting.push(edit);
  }
  const edits = [edit];
  queued2.set(store, edits);
  afterBind(() => {
    queued2.delete(store);
    const draft = {};
    for (const run of edits) {
      run(draft);
    }
    store.set(draft);
  });
}
function keyWhileBound(store, field, key) {
  const edit = (change) => later(store, (draft) => {
    draft[field] = change(draft[field] ?? store.get()[field]);
  });
  let bound = true;
  let added = false;
  edit((keys) => {
    if (!bound) {
      return keys;
    }
    added = true;
    return [...keys, key];
  });
  return () => {
    bound = false;
    edit((keys) => {
      if (!added) {
        return keys;
      }
      const index = keys.indexOf(key);
      return index === -1 ? keys : keys.filter((_, at) => at !== index);
    });
  };
}
function flagWhileBound(store, key, { now = false } = {}) {
  const flag = (value) => now ? store.set({ [key]: value }) : later(store, (draft) => draft[key] = value);
  flag(true);
  return () => flag(false);
}
function settleFlag(store, key) {
  later(store, (draft) => {
    if (draft[key] === undefined && store.get()[key] === null) {
      draft[key] = false;
    }
  });
}

// node_modules/@ui-sdk/core/dist/foundation/popups/popup-slots.js
init_part();
function triggerKeydown(internal, event, el, key, props) {
  if (internal.press?.keydown(event, el, key, props) || internal.focus?.keydown(event)) {
    return;
  }
  internal.popup.triggerKeydown(event);
}
function contentKeydown(internal, event, el) {
  if (ownsEvent(el, event)) {
    internal.popup.keydown(event);
  }
}
function bindPopupContent(el, internal, key, part) {
  const {
    preset,
    control,
    contentProps,
    triggerElement,
    element,
    popup,
    press,
    rules,
    presentation
  } = internal;
  const { placement } = preset;
  preset.resetStyles?.bind(el);
  const inline = !!contentProps(key).inline;
  return (presentation ?? popup).bind(el, {
    inline,
    anchor: () => control.anchor() ?? placement?.anchor(el, contentProps().anchor, triggerElement),
    position: placement && !inline ? () => placement.options(contentProps(key), { side: preset.side, align: "center" }, element("arrow")) : undefined,
    rendered: part && ((listener) => onProps(part, listener)),
    initialFocus: press && (() => press.initialFocus(popup.element(), contentProps().initialFocus, rules?.preferredFocus)),
    chosenFocus: press && (() => (contentProps().initialFocus ?? "auto") !== "auto"),
    backdrop: () => element("backdrop"),
    ...rules?.bind?.()
  });
}
function bindTrigger(store, key, next) {
  if (store.get().trigger === null) {
    store.set({ trigger: key });
  }
  return () => {
    if (store.get().trigger === key && !store.get().open) {
      store.set({ trigger: next?.(key) ?? null });
    }
  };
}
function popupTrigger(slot) {
  return slot({
    props: {
      id: "id",
      disabled: "boolean",
      focusableWhenDisabled: "boolean",
      payload: "value"
    },
    state: (state, { key, props }) => ({
      open: state.open && (state.trigger === null || state.trigger === key),
      disabled: !!props.disabled
    }),
    attrs: (state, { id, key, props, api }) => {
      const { press, focus, role } = api.internal;
      return (press ?? focus)?.triggerAttrs(state, id, key, props, role) ?? {};
    },
    on: {
      pointerenter: (event, { api, key, props }) => !props.disabled && api.internal.hover?.enter(event, key, props.payload),
      pointerleave: (event, { api }) => api.internal.hover?.leave(event),
      focusin: (event, { api, key, props }) => !props.disabled && api.internal.focus?.enter(key, props.payload, event),
      focusout: (event, { api }) => api.internal.focus?.leave(event),
      keydown: (event, { api, el, key, props }) => el && triggerKeydown(api.internal, event, el, key, props)
    },
    press: ({ api, key, props }, event) => api.internal.press?.press(key, props, event),
    bind(el, { api, key, id, store }) {
      if (dev) {
        checkName(el, "The trigger", { component: api.internal.label, id });
      }
      const unbind = bindTrigger(store, key, api.internal.nextTrigger);
      if (store.get().trigger === key && !el.hasAttribute("id")) {
        el.id = `${id}-trigger`;
      }
      return unbind;
    }
  });
}
function popupContent(slot) {
  return slot({
    props: {
      side: "string",
      align: "string",
      sideOffset: "number",
      alignOffset: "number",
      collisionPadding: "number",
      container: "value",
      arrowPadding: "number",
      anchor: "string",
      initialFocus: "string",
      finalFocus: "string",
      keepMounted: "boolean"
    },
    connect: registerPopupElement,
    role: (state, { api }) => api.internal.role,
    roles: ["dialog", "alertdialog", "menu", "tooltip"],
    keys: ["Tab"],
    state: (state) => ({
      open: state.open,
      modal: state.modal,
      presentation: state.presentation,
      payload: state.payload
    }),
    present: (state, { props, api }) => state.mounted || !!props.keepMounted || api.internal.role === "tooltip",
    attrs: (state, { id, api }) => {
      const { role, press, triggerName } = api.internal;
      return {
        ...popupContentAttrs(state, id),
        tabindex: role === "tooltip" ? undefined : "-1",
        ...press?.contentAttrs(state, id, role),
        ...triggerName?.contentAttrs(state, id)
      };
    },
    on: {
      keydown: (event, { api, el }) => el && contentKeydown(api.internal, event, el),
      pointerenter: (event, { api }) => api.internal.hover?.enter(event),
      pointerleave: (event, { api }) => api.internal.hover?.leaveContent(event)
    },
    bind(el, part) {
      settleFlag(part.store, "titled");
      const name = () => {
        const named = el.hasAttribute("aria-label");
        if (named !== !!part.store.get().named) {
          later(part.store, (draft) => {
            draft.named = named;
          });
        }
      };
      name();
      const observer = new MutationObserver(name);
      observer.observe(el, { attributeFilter: ["aria-label"] });
      const unbind = bindPopupContent(el, part.api.internal, part.key, part);
      return () => {
        observer.disconnect();
        unbind?.();
      };
    }
  });
}
function popupArrow(slot) {
  return slot({
    state: (state) => ({ open: state.open }),
    attrs: (state) => ({ "aria-hidden": "true", ...openAttrs(state.open) }),
    bind(_, { api }) {
      api.internal.popup.checkPlacement();
    }
  });
}

// node_modules/@ui-sdk/core/dist/foundation/popups/modal-attribute.js
function pointerModalAttribute(attribute) {
  if (attribute === null) {
    return;
  }
  if (attribute === "false") {
    return false;
  }
  if (attribute === "pointer") {
    return "pointer";
  }
  return true;
}

// node_modules/@ui-sdk/core/dist/foundation/popups/presentation.js
init_env();
var loading;
var load = () => loading ??= Promise.resolve().then(() => (init_sheet_presentation(), exports_sheet_presentation));
var matches = (query) => isBrowser && typeof matchMedia === "function" && matchMedia(query).matches;
function createPresentation(store, layer, setting, fallback, dismissal) {
  const resolve = () => {
    const value2 = setting();
    const phone = value2 === "auto" && matches("(max-width: 640px) and (pointer: coarse)");
    return value2 === "sheet" || phone ? "sheet" : fallback;
  };
  const open = () => store.set({ presentation: resolve() });
  const value = setting();
  if (value === "sheet") {
    open();
  }
  if (isBrowser && !loading && (value === "sheet" || value === "auto" && matches("(pointer: coarse)"))) {
    (window.requestIdleCallback ?? setTimeout)(() => load().then((sheet) => sheet.prepareVariables()));
  }
  return {
    open,
    resolve,
    bind(el, config) {
      const popup = layer();
      if (setting() === "auto" && popup.opener() === "initial" && store.get().open) {
        queueMicrotask(open);
      }
      if (store.get().presentation !== "sheet") {
        return popup.bind(el, config);
      }
      let cleanup;
      let cancelled = false;
      const hide = () => el.hidden || (el.hidden = true);
      const hidden = new MutationObserver(hide);
      const show = (present) => {
        hidden.disconnect();
        if (!cancelled) {
          cleanup = present();
        }
      };
      load().then(({ presentSheet }) => show(() => presentSheet(el, popup, { ...dismissal?.sheet, ...config })), () => show(() => popup.bind(el, config)));
      hide();
      hidden.observe(el, { attributeFilter: ["hidden"] });
      const unregister = registerPopupElement(el);
      return () => {
        cancelled = true;
        hidden.disconnect();
        unregister();
        cleanup?.();
      };
    }
  };
}
var sheetModal = (presentation, setting, fallback) => setting ?? (presentation === "sheet" ? true : fallback);

// node_modules/@ui-sdk/core/dist/foundation/popups/dismissal.js
function createDismissal(options, rules = {}) {
  const dismissible = () => options().dismissible !== false;
  const attempt = (reason, event) => options().onDismissAttempt?.({
    reason,
    event
  });
  return {
    allows(reason, event) {
      const refused = rules.refusal?.(reason) ?? (isDismissal(reason) && !dismissible() ? "attempt" : undefined);
      if (!refused) {
        return true;
      }
      if (refused === "attempt" && reason !== "focus-out" && reason !== "window-blur") {
        attempt(reason, event);
        rules.refused?.(reason);
      }
      return false;
    },
    sheet: {
      dismissible,
      onDismissAttempt: (event) => attempt("swipe", event)
    }
  };
}

// node_modules/@ui-sdk/core/dist/components/menu/menu-api.js
init_env();

// node_modules/@ui-sdk/core/dist/foundation/text/accessible-name.js
var implicitRoles = [
  ["button", "button"],
  ["a[href]", "link"],
  ["input[type=checkbox][switch]", "switch"],
  ["input[type=checkbox]", "checkbox"],
  ["input[type=radio]", "radio"],
  ["input[type=range]", "slider"],
  ["dialog", "dialog"],
  ["h1, h2, h3, h4, h5, h6", "heading"]
];
var namedByContent = /* @__PURE__ */ new Set([
  "button",
  "cell",
  "checkbox",
  "columnheader",
  "gridcell",
  "heading",
  "link",
  "menuitem",
  "menuitemcheckbox",
  "menuitemradio",
  "option",
  "radio",
  "row",
  "rowheader",
  "switch",
  "tab",
  "treeitem"
]);
function roleOf(el) {
  const explicit = el.getAttribute("role")?.trim().split(/\s+/)[0];
  if (explicit) {
    return explicit;
  }
  return implicitRoles.find(([selector]) => el.matches(selector))?.[1] ?? "";
}
function isHidden3(el) {
  if (el.hasAttribute("hidden") || el.getAttribute("aria-hidden") === "true") {
    return true;
  }
  const style = el.ownerDocument.defaultView?.getComputedStyle(el);
  return style?.display === "none" || style?.visibility === "hidden";
}
function byId(el, id) {
  const root = el.getRootNode();
  return root.getElementById?.(id) ?? null;
}
function labelledByOf(el) {
  return (el.getAttribute("aria-labelledby") ?? "").split(/\s+/).map((id) => id && byId(el, id)).filter((label) => !!label).map((label) => label.getAttribute("aria-label") ?? contentOf(label, true)).join(" ");
}
function embeddedName(el) {
  if (el.localName === "img") {
    return el.getAttribute("alt") ?? "";
  }
  if (el.localName !== "svg") {
    return "";
  }
  return [...el.children].find((child) => child.localName === "title")?.textContent ?? "";
}
function nameWithin(el, labelling, hidden) {
  if (el.matches("input, select, textarea")) {
    return "";
  }
  const own = !labelling && labelledByOf(el) || el.getAttribute("aria-label")?.trim() || embeddedName(el);
  if (own) {
    return ` ${own} `;
  }
  if (el.localName === "svg") {
    return "";
  }
  const content = contentOf(el, labelling, hidden);
  const title = el.getAttribute("title");
  return content || (title ? ` ${title} ` : "");
}
function contentOf(el, labelling = false, hidden = isHidden3(el)) {
  let text = "";
  for (const node of el.childNodes) {
    if (node.nodeType === Node.TEXT_NODE) {
      text += node.nodeValue;
    } else if (node.nodeType === Node.ELEMENT_NODE && (hidden || !isHidden3(node))) {
      const name = nameWithin(node, labelling, hidden);
      text += apart(node, name) ? ` ${name} ` : name;
    }
  }
  return text;
}
function apart(el, name) {
  const display = el.ownerDocument.defaultView?.getComputedStyle(el).display;
  return !!display && display !== "inline" && (!display.startsWith("inline") || !!name.trim());
}
var labelsOf = (el) => [...el.labels ?? []].map((label) => contentOf(label)).join(" ");
var nameSources = [
  labelledByOf,
  (el) => el.getAttribute("aria-label") ?? "",
  labelsOf,
  embeddedName,
  (el) => namedByContent.has(roleOf(el)) ? contentOf(el) : "",
  (el) => el.getAttribute("title") ?? ""
];
var labelsLast = [
  ...nameSources.filter((source) => source !== labelsOf),
  labelsOf
];

// node_modules/@ui-sdk/core/dist/foundation/popups/hover.js
init_events();

// node_modules/@ui-sdk/core/dist/foundation/popups/bridge.js
function bridgeBetween(trigger, popup, padding = 4) {
  const corners = [trigger, popup].flatMap((box) => [
    { x: box.left - padding, y: box.top - padding },
    { x: box.right + padding, y: box.top - padding },
    { x: box.right + padding, y: box.bottom + padding },
    { x: box.left - padding, y: box.bottom + padding }
  ]);
  const hull = convexHull(corners);
  return (x, y) => {
    for (let index = 0;index < hull.length; index++) {
      const from = hull[index];
      const to = hull[(index + 1) % hull.length];
      if ((to.x - from.x) * (y - from.y) - (to.y - from.y) * (x - from.x) < 0) {
        return false;
      }
    }
    return true;
  };
}
function cross(a, b, c) {
  return (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
}
function convexHull(points) {
  const sorted = [...points].sort((a, b) => a.x - b.x || a.y - b.y);
  const half = (list) => {
    const chain = [];
    for (const point of list) {
      while (chain.length >= 2 && cross(chain[chain.length - 2], chain[chain.length - 1], point) <= 0) {
        chain.pop();
      }
      chain.push(point);
    }
    chain.pop();
    return chain;
  };
  return [...half(sorted), ...half(sorted.reverse())];
}

// node_modules/@ui-sdk/core/dist/foundation/popups/hover.js
function createHoverIntent(options) {
  let openTimer;
  let closeTimer;
  let stopBridge;
  function stopWatching() {
    stopBridge?.();
    stopBridge = undefined;
  }
  function clear() {
    clearTimeout(openTimer);
    clearTimeout(closeTimer);
    stopWatching();
  }
  function scheduleClose(event) {
    stopWatching();
    clearTimeout(closeTimer);
    closeTimer = setTimeout(() => options.close(event), options.closeDelay());
  }
  return {
    clear,
    enter(event, open, delay = 0) {
      if (event.pointerType === "touch") {
        return;
      }
      clearTimeout(closeTimer);
      stopWatching();
      if (!open) {
        return;
      }
      clearTimeout(openTimer);
      if (delay > 0) {
        openTimer = setTimeout(open, delay);
      } else {
        open();
      }
    },
    leave(event) {
      if (event.pointerType === "touch") {
        return;
      }
      clearTimeout(openTimer);
      if (!options.closesOnLeave()) {
        return;
      }
      const trigger = options.trigger();
      const popup = options.popup();
      if (!trigger || !popup) {
        return scheduleClose(event);
      }
      const inside = bridgeBetween(trigger.getBoundingClientRect(), popup.getBoundingClientRect());
      if (!inside(event.clientX, event.clientY)) {
        return scheduleClose(event);
      }
      stopWatching();
      stopBridge = on(popup.ownerDocument, "pointermove", (move) => {
        if (!inside(move.clientX, move.clientY)) {
          scheduleClose(move);
        }
      });
    }
  };
}

// node_modules/@ui-sdk/core/dist/foundation/popups/popup-features.js
function contentAnchor(el, setting, fallback) {
  if (typeof setting !== "string") {
    return setting ?? fallback();
  }
  const root = el.getRootNode();
  const own = root === el.ownerDocument ? null : root.querySelector(setting);
  return own ?? el.ownerDocument.querySelector(setting);
}
function placementOptions(props, defaults, arrow) {
  return {
    side: props.side ?? defaults.side ?? "bottom",
    align: props.align ?? defaults.align,
    sideOffset: props.sideOffset ?? defaults.sideOffset ?? 4,
    alignOffset: props.alignOffset ?? defaults.alignOffset ?? 0,
    collisionPadding: props.collisionPadding,
    arrow,
    arrowPadding: props.arrowPadding
  };
}
var placement = {
  position,
  prepare: () => whenKept(preparePosition),
  anchor: contentAnchor,
  options: placementOptions
};
var hoverOpened = /* @__PURE__ */ new Set;
function closeOtherHovered(core, trigger, event) {
  for (const other of hoverOpened) {
    const popup = other.popup.element();
    if (!other.store.get().open || other.popup.opener() !== "hover") {
      hoverOpened.delete(other);
    } else if (other !== core && !popup?.contains(trigger ?? null) && !popup?.contains(document.activeElement)) {
      other.control.hide({ reason: "trigger-hover", event, focus: false });
    }
  }
}
function hoverOpening(core, group) {
  const { store, options, preset } = core;
  core.onDestroy(() => hoverOpened.delete(core));
  const intent = createHoverIntent({
    trigger: core.triggerElement,
    popup: () => core.popup.element(),
    closesOnLeave: () => store.get().open && core.popup.opener() === "hover",
    closeDelay: () => options().closeDelay ?? preset.closeDelay ?? 0,
    close(event) {
      if (core.popup.element()?.contains(document.activeElement)) {
        return;
      }
      core.control.hide({ reason: "trigger-hover", event, focus: false });
    }
  });
  core.onDestroy(intent.clear);
  const opens = () => (!preset.press || !!options().openOnHover) && !options().disabled;
  const leave = (event) => opens() && intent.leave(event);
  return {
    clear: intent.clear,
    enter(event, key, payload) {
      if (!opens()) {
        return;
      }
      if (key === undefined) {
        return intent.enter(event);
      }
      const open = () => {
        if (!opens() || core.triggerDisabled(key)) {
          return;
        }
        if (!group) {
          closeOtherHovered(core, core.element(core.triggerSlot, key), event);
          hoverOpened.add(core);
        }
        core.control.show({
          by: "hover",
          event,
          reason: "trigger-hover",
          trigger: key,
          payload
        });
      };
      if (store.get().open) {
        intent.enter(event);
        if (store.get().trigger !== key) {
          open();
        }
        return;
      }
      const delay = options().delay ?? preset.delay ?? 300;
      intent.enter(event, open, group ? group.delay(delay) : delay);
    },
    leave,
    leaveContent(event) {
      const target = event.relatedTarget;
      if (!target || !core.triggerElement()?.contains(target)) {
        leave(event);
      }
    }
  };
}
function focusOpening(core) {
  const { store, options, preset } = core;
  let timer;
  const clear = () => clearTimeout(timer);
  core.onDestroy(clear);
  return {
    clear,
    enter(key, payload, event) {
      if (options().disabled || !isFocusFromKeyboard()) {
        return;
      }
      const open = () => {
        if (!options().disabled && !core.triggerDisabled(key) && core.element(core.triggerSlot, key)?.contains(document.activeElement)) {
          core.control.show({
            by: "keyboard",
            event,
            reason: "trigger-focus",
            trigger: key,
            payload
          });
        }
      };
      const wait = preset.focusDelay ?? options().delay ?? preset.delay ?? 0;
      clear();
      if (store.get().open) {
        open();
        return;
      }
      if (wait > 0) {
        timer = setTimeout(open, wait);
      } else {
        open();
      }
    },
    leave(event) {
      clear();
      if (!store.get().open || core.popup.opener() === "hover") {
        return;
      }
      const next = event.relatedTarget;
      if (next && (core.popup.element()?.contains(next) || [...core.parts()].some((part) => part.slot === core.triggerSlot && part.el?.contains(next) && !core.triggerDisabled(part.key)))) {
        return;
      }
      core.control.hide({ reason: "focus-out", event, focus: false });
    },
    keydown(event) {
      const content = core.popup.element();
      return event.key === "Tab" && !(content && composedTabbables(content).length);
    },
    triggerAttrs(state, id, key, props, role) {
      const active = state.trigger === null || state.trigger === key;
      return {
        ...openAttrs(state.open && active),
        "aria-describedby": role === "tooltip" && active ? `${id}-content` : undefined,
        "data-disabled": props.disabled ? "" : undefined
      };
    }
  };
}
var warmFor = 400;
var warm = {
  close: undefined,
  closedAt: -Infinity
};
var isWarm = () => !!warm.close || performance.now() - warm.closedAt < warmFor;
function takeoverReason(event) {
  if (!event) {
    return "imperative";
  }
  if (event.type.startsWith("focus")) {
    return "focus-out";
  }
  if (event.type.startsWith("pointer")) {
    return "trigger-hover";
  }
  return "outside-press";
}
function warmGroup(core) {
  const closeForOther = (event) => core.control.hide({ reason: takeoverReason(event), event });
  function closeOthers(event) {
    if (warm.close !== closeForOther) {
      warm.close?.(event);
    }
  }
  let instant = false;
  core.onDestroy(() => {
    if (warm.close === closeForOther) {
      warm.close = undefined;
    }
  });
  return {
    delay: (delay) => isWarm() ? 0 : delay,
    opening: closeOthers,
    change(open) {
      if (open) {
        instant = isWarm();
        closeOthers();
        warm.close = closeForOther;
        return;
      }
      if (warm.close !== closeForOther) {
        return;
      }
      warm.close = undefined;
      warm.closedAt = performance.now();
    },
    instant: () => instant,
    join() {
      if (core.store.get().open && !warm.close) {
        warm.close = closeForOther;
      }
    }
  };
}
var resetSelectors = /* @__PURE__ */ new Map;
function selectorsFor(name, contentSlot) {
  const key = `${name}-${contentSlot}`;
  let known = resetSelectors.get(key);
  if (!known) {
    known = [`[data-slot="${key}"]`, `[data-slot="${name}-backdrop"]`];
    resetSelectors.set(key, known);
  }
  return known;
}
var styleReset = {
  prepare(name, contentSlot) {
    const known = selectorsFor(name, contentSlot);
    whenKept(() => prepareReset(known));
  },
  prepareClient(name, contentSlot) {
    prepareReset(selectorsFor(name, contentSlot));
  },
  bind(el) {
    resetPopoverStyles(el.ownerDocument, [
      `[data-slot="${el.getAttribute("data-slot")}"]`
    ]);
  }
};

// node_modules/@ui-sdk/core/dist/foundation/popups/popup-payload.js
function createPopupPayload(store, change) {
  return {
    opening(trigger, payload, details) {
      const previous = {
        trigger: store.get().trigger,
        payload: store.get().payload
      };
      if (trigger !== undefined) {
        store.set({ trigger });
      }
      change(payload, details);
      return () => store.set(previous);
    },
    handOver(trigger, payload, details) {
      store.set({ trigger });
      change(payload, details);
    },
    reopening(openOptions, details) {
      return "payload" in openOptions && change(openOptions.payload, details);
    }
  };
}

// node_modules/@ui-sdk/core/dist/foundation/popups/popup-presets.js
function sheetPresentation(core, dismissal) {
  const dialog = core.preset.behavior === "dialog";
  if (dialog) {
    core.store.set({ presentation: "dialog" });
  }
  return createPresentation(core.store, () => core.popup, () => core.rules?.presentation ? core.rules.presentation() : core.options().presentation, dialog ? "dialog" : "popover", dismissal);
}
var menuPreset = {
  payload: createPopupPayload,
  behavior: "menu",
  role: "menu",
  dismissal: createDismissal,
  placement,
  presentation: sheetPresentation
};

// node_modules/@ui-sdk/core/dist/foundation/popups/safe-area.js
function createSafeArea({ restTimeout = 300 } = {}) {
  let apex;
  let popup;
  let axis = "x";
  let last;
  let restTimer;
  let expired = false;
  return {
    start(point, target, along = "x") {
      apex = point;
      last = point;
      popup = target;
      axis = along;
      expired = false;
    },
    stop() {
      apex = popup = last = undefined;
      clearTimeout(restTimer);
    },
    active: () => !!apex && !expired,
    contains(point, onRest) {
      if (!apex || !popup || expired) {
        return false;
      }
      const rect = popup.getBoundingClientRect();
      const near = axis === "x" ? rect.left >= apex.x ? rect.left : rect.right : rect.top >= apex.y ? rect.top : rect.bottom;
      const inside = axis === "x" ? inTriangle(point, apex, { x: near, y: rect.top - 8 }, { x: near, y: rect.bottom + 8 }) : inTriangle(point, apex, { x: rect.left - 8, y: near }, { x: rect.right + 8, y: near });
      const progressing = !last || Math.abs(near - point[axis]) <= Math.abs(near - last[axis]) + 1;
      last = point;
      clearTimeout(restTimer);
      if (!inside || !progressing) {
        return false;
      }
      restTimer = setTimeout(() => {
        expired = true;
        onRest();
      }, restTimeout);
      return true;
    }
  };
}
function inTriangle(p, a, b, c) {
  const sign = (p1, p2, p3) => (p1.x - p3.x) * (p2.y - p3.y) - (p2.x - p3.x) * (p1.y - p3.y);
  const d1 = sign(p, a, b);
  const d2 = sign(p, b, c);
  const d3 = sign(p, c, a);
  const negative = d1 < 0 || d2 < 0 || d3 < 0;
  const positive = d1 > 0 || d2 > 0 || d3 > 0;
  return !(negative && positive);
}

// node_modules/@ui-sdk/core/dist/components/menu/menu-api.js
init_events();

// node_modules/@ui-sdk/core/dist/foundation/shortcuts/shortcuts.js
init_dev_stub();

// node_modules/@ui-sdk/core/dist/foundation/shortcuts/create-shortcuts.js
init_dev_stub();
init_env();
init_events();

// node_modules/@ui-sdk/core/dist/foundation/shortcuts/shortcut-order.js
function shortcutOrder(layer, find, persistent = () => false, inPopup = () => false) {
  if (!layer) {
    return 0;
  }
  const el = typeof layer === "function" ? layer() : layer;
  if (!el || !el.isConnected) {
    return null;
  }
  if (persistent(el)) {
    return Infinity;
  }
  const open = find(el);
  if (open) {
    return open.order ?? 0;
  }
  return inPopup(el) ? null : 0;
}
function isShortcutAllowed(order, blocking) {
  if (order === null) {
    return false;
  }
  return blocking === undefined || order >= blocking;
}
function isTypingIn(target) {
  if (!target || !target.tagName) {
    return false;
  }
  const el = target;
  if (el.isContentEditable) {
    return true;
  }
  if (el.tagName === "TEXTAREA" || el.tagName === "SELECT") {
    return true;
  }
  if (el.tagName !== "INPUT") {
    return false;
  }
  const type = el.type;
  return !/^(button|checkbox|radio|submit|reset|range|color|file|image)$/.test(type);
}

// node_modules/@ui-sdk/core/dist/foundation/shortcuts/create-shortcuts.js
var keysOf2 = (entry) => (typeof entry.keys === "function" ? entry.keys() : entry.keys) || undefined;
function escapesLayerAbove(order) {
  const top = activeLayers().filter((layer) => (layer.el?.ownerDocument ?? document) === document).at(-1);
  return !!top?.onEscape && top.takesEscape?.() !== false && (top.order ?? 0) > order;
}
function normalize3(keys) {
  return ariaKeyshortcuts(keys, true).split("+").sort().join("+");
}
function createShortcuts() {
  const entries = [];
  const scopes = /* @__PURE__ */ new Set;
  let next = 0;
  let off;
  function topBlocking() {
    return activeLayers().filter((layer) => layer.blocking).at(-1)?.order;
  }
  function runnable(entry, blocking) {
    const { scope, when, layer } = entry.options;
    if (scope !== undefined && !scopes.has(scope)) {
      return null;
    }
    if (when && !when()) {
      return null;
    }
    const order = shortcutOrder(layer, findLayer, inPersistentLayer, inPopupElement);
    return isShortcutAllowed(order, blocking) ? order : null;
  }
  function onKeydown(event) {
    if (event.defaultPrevented || isComposing(event)) {
      return;
    }
    let context;
    let best;
    const apple = isApple();
    for (const entry of entries) {
      const keys = keysOf2(entry);
      if (!keys || !matchesShortcut(event, keys, apple)) {
        continue;
      }
      context ??= {
        typing: isTypingIn(event.composedPath()[0]),
        blocking: topBlocking()
      };
      if (context.typing && !entry.options.allowInInput && !hasCommandModifier(keys)) {
        continue;
      }
      const order = runnable(entry, context.blocking);
      if (order === null) {
        continue;
      }
      if (!best || order > best.order || order === best.order && entry.id > best.entry.id) {
        best = { entry, order };
      }
    }
    if (!best || event.repeat && !best.entry.options.repeat || event.key === "Escape" && escapesLayerAbove(best.order)) {
      return;
    }
    event.preventDefault();
    best.entry.handler(event);
  }
  function listen() {
    if (off || !isBrowser) {
      return;
    }
    off = on(document, "keydown", onKeydown);
  }
  return {
    register(keys, handler, options = {}) {
      const key = typeof keys === "string" ? normalize3(keys) : undefined;
      const clash = dev && key !== undefined && !options.when && entries.some((entry2) => typeof entry2.keys === "string" && normalize3(entry2.keys) === key && entry2.options.scope === options.scope && entry2.options.layer === options.layer && !entry2.options.when);
      if (clash) {
        warn(`The shortcut "${keys}" is registered twice in the same scope. The newest one wins.`);
      }
      const entry = { keys, handler, options, id: next++ };
      entries.push(entry);
      listen();
      return () => {
        const index = entries.indexOf(entry);
        if (index !== -1) {
          entries.splice(index, 1);
        }
        if (!entries.length) {
          off?.();
          off = undefined;
        }
      };
    },
    list() {
      const blocking = isBrowser ? topBlocking() : undefined;
      const apple = isApple();
      return entries.filter((entry) => !!keysOf2(entry) && runnable(entry, blocking) !== null).map((entry) => ({
        keys: keysOf2(entry),
        hint: formatShortcut(keysOf2(entry), apple),
        ariaKeyshortcuts: ariaKeyshortcuts(keysOf2(entry), apple),
        description: entry.options.description,
        scope: entry.options.scope
      }));
    },
    setScope(name, active) {
      if (active) {
        scopes.add(name);
      } else {
        scopes.delete(name);
      }
    },
    isScopeActive: (name) => scopes.has(name),
    destroy() {
      entries.length = 0;
      scopes.clear();
      off?.();
      off = undefined;
    }
  };
}

// node_modules/@ui-sdk/core/dist/foundation/shortcuts/shortcuts.js
var shortcuts = globalThis[/* @__PURE__ */ Symbol.for("ui-sdk.shortcuts@1")] ??= createShortcuts();
exposeShortcuts(() => shortcuts.list());

// node_modules/@ui-sdk/core/dist/components/menu/menu-api.js
var itemSelector = '[role="menuitem"],[role="menuitemcheckbox"],[role="menuitemradio"]';
function eachShortcut(items, run) {
  for (const item of items) {
    if (typeof item === "string") {
      continue;
    }
    if ((item.type ?? "item") === "item" && "shortcut" in item && item.shortcut && !item.disabled) {
      run(item.value, item.shortcut);
    }
    if (item.type === "group" || item.type === "submenu" && !item.disabled) {
      eachShortcut(item.items, run);
    }
  }
}
function wait(store, key, pending, done) {
  store.set({ pending: [...store.get().pending, key] });
  const settled = () => store.get().pending.filter((other) => other !== key);
  pending.then(() => {
    store.set({ pending: settled() });
    done();
  }, (reason) => store.set({ pending: settled(), error: { key, reason } }));
}
function bindItemShortcuts(store, layer, run) {
  let bound;
  let offs;
  const sync = () => {
    const { shortcutItems } = store.get();
    if (shortcutItems === bound) {
      return;
    }
    bound = shortcutItems;
    if (offs) {
      offs.forEach((off) => off());
      offs = undefined;
    }
    if (!shortcutItems) {
      return;
    }
    const runShortcut = (value) => {
      const key = `shortcut:${value}`;
      if (store.get().pending.includes(key)) {
        return;
      }
      if (store.get().error?.key === key) {
        store.set({ error: null });
      }
      const result = run(value);
      if (isPromise(result)) {
        wait(store, key, result, () => {});
      }
    };
    const registered = [];
    eachShortcut(shortcutItems, (value, shortcut) => registered.push(shortcuts.register(shortcut, () => runShortcut(value), { layer })));
    if (registered.length) {
      offs = registered;
    }
  };
  sync();
  const unsubscribe = store.subscribe(sync);
  return () => {
    unsubscribe();
    offs?.forEach((off) => off());
  };
}
function menuApiBody(context) {
  const { id, store, options, element, props } = context;
  deriveOpen(context, ["highlighted"], (open) => open ? undefined : { highlighted: null });
  const parent = options().parent;
  const entries = createOrder();
  const byElement = /* @__PURE__ */ new WeakMap;
  const children = /* @__PURE__ */ new Set;
  const typeahead = createTypeahead();
  const safeArea = createSafeArea();
  let pendingFocus = "none";
  announcePending({ ...context, options: () => root().options() }, () => store.get().pending.length > 0);
  let hoverTimer;
  let session = 0;
  let pointerX = NaN;
  let pointerY = NaN;
  const menubarOf = parent ? undefined : options().menubar;
  const bar = () => menubarOf?.();
  function activeTrigger() {
    const key = store.get().trigger;
    if (key === null) {
      return {
        el: element("trigger") ?? element("context-trigger"),
        context: false
      };
    }
    const button = element("trigger", key);
    if (button) {
      return { el: button, context: false };
    }
    return { el: element("context-trigger", key), context: true };
  }
  const triggerElement = () => activeTrigger().el;
  const pressesTrigger = (target) => elements(context, "trigger").some(({ el, props: props2 }) => el.contains(target) && !triggerDisabled(store.get(), props2));
  const kit = createPopup(context, {
    preset: menuPreset,
    behavior: { blur: parent ? "never" : "always" },
    rules: () => ({
      trigger: triggerElement,
      dismiss(reason, { event, focus, returnValue }) {
        if (reason === "focus-out") {
          root().focusTrigger();
          return root().hide({ reason, event, focus: false });
        }
        hide({
          reason,
          event,
          focus: reason === "outside-press" ? false : focus === true,
          returnValue
        });
      },
      contains(target, event) {
        if ([...children].some((child) => child.treeContains(target))) {
          return true;
        }
        if (bar()?.internal.onTrigger(target)) {
          return true;
        }
        if (event && pressesTrigger(target)) {
          return true;
        }
        const { el, context: context2 } = activeTrigger();
        if (!el?.contains(target)) {
          return false;
        }
        return !context2 || event?.button === 2;
      },
      modal: () => ({
        ...modalTriple(root().modalSetting()),
        ...parent && { inertAndLock: false }
      }),
      persistent: () => {
        const barElement = bar()?.internal.element();
        return barElement && root().modalSetting() === true ? [barElement] : [];
      },
      parent: parent && (() => parent.internal.layer()),
      presentation: () => parent ? parent.presentation() : bar() || activeTrigger().context ? "popover" : options().presentation,
      onOpenChange(open) {
        parent?.internal.childOpenChanged(id, open);
        bar()?.internal.openChanged(id, open);
        if (open) {
          return;
        }
        session++;
        clearTimeout(hoverTimer);
        safeArea.stop();
        typeahead.reset();
        children.forEach((child) => child.hide({ reason: "parent-close", focus: false }));
        store.set({ highlighted: null });
      },
      onEscape: parent ? (event) => {
        hide({ reason: "escape-key", event, focus: false });
        focusTriggerItem();
      } : undefined,
      open(request, open) {
        const { event } = request;
        const siblings = parent ? [...parent.internal.children] : [];
        if (!siblings.every((sibling) => sibling === api || closes(sibling, "submenu-switch"))) {
          return;
        }
        if (bar()?.internal.opening(id, event) === false) {
          return;
        }
        pendingFocus = request.focus ?? "first";
        openedByHover = request.reason === "trigger-hover";
        open(request.by ?? openerOf(event));
      },
      reopen(request) {
        pendingFocus = request.focus ?? "first";
        runPendingFocus()?.focus({ preventScroll: true });
      },
      close({ reason, event }, close) {
        const child = openChild();
        if (child && !withSource(changeSource(reason, event), () => closes(child, "parent-close"))) {
          return;
        }
        const el = popup.element();
        const active = el && activeElement(el.ownerDocument);
        const held = reason === "parent-close" && !!active && composedContains(el, active);
        if (close() && held) {
          focusTriggerItem();
        }
      }
    })
  });
  const popup = kit.internal.popup;
  const presentation = kit.internal.presentation;
  const control = kit.internal.control;
  const { show, hide } = control;
  function root() {
    return parent ? parent.root() : api;
  }
  function entryFor(key) {
    const entry = key === null ? undefined : entries.get(key);
    return entry?.el.isConnected ? entry : undefined;
  }
  const entryOf = (el) => byElement.get(el);
  function highlight(key, { focus = true, scroll = false } = {}) {
    const found = entryFor(key);
    const child = openChild();
    if (child && found?.el !== child.triggerElement() && key !== null && !closes(child, "submenu-switch")) {
      return;
    }
    store.set({ highlighted: key });
    if (!focus) {
      return;
    }
    if (found) {
      found.el.focus({ preventScroll: true });
      if (scroll) {
        found.el.scrollIntoView({ block: "nearest" });
      }
    } else {
      popup.element()?.focus({ preventScroll: true });
    }
  }
  function openChild() {
    return [...children].find((child) => child.isOpen());
  }
  function closes(menu, reason, event) {
    return !menu.isOpen() || menu.hide({ reason, event, focus: false });
  }
  function focusTrigger() {
    triggerElement()?.focus({ preventScroll: true });
  }
  let lastHighlighted;
  store.subscribe(() => {
    const next = entryFor(store.get().highlighted)?.el;
    if (next === lastHighlighted) {
      return;
    }
    lastHighlighted?.removeAttribute("data-highlighted");
    next?.setAttribute("data-highlighted", "");
    lastHighlighted = next;
  });
  function focusTriggerItem() {
    const trigger = element("trigger");
    const key = trigger && parent?.internal.entryOf(trigger)?.key;
    if (key !== undefined && parent) {
      parent.internal.highlight(key);
    }
  }
  function checkboxValue(itemProps) {
    return itemProps.checked ?? store.get().values[itemProps.value] ?? itemProps.defaultChecked ?? false;
  }
  const places = /* @__PURE__ */ new Map;
  store.subscribe(() => {
    const content = props("content");
    if (places.size && !store.get().mounted && !content?.keepMounted) {
      places.clear();
    }
  });
  function placeKey(group, groupProps) {
    if (!groupProps?.unnamed || !store.get().mounted) {
      return;
    }
    let place = places.get(group);
    if (place === undefined) {
      place = places.size;
      places.set(group, place);
    }
    return `radio@${place}`;
  }
  function forgetOtherPlace(group) {
    const place = placeKey(group, props("radio-group", group));
    const { values } = store.get();
    const kept = place && values[place];
    if (place && kept !== undefined && values[`radio:${group}`] === undefined && !entries.get(`${group}:${kept}`)) {
      const { [place]: _, ...rest } = values;
      store.set({ values: rest });
    }
  }
  function radioValue(group) {
    const groupProps = props("radio-group", group);
    const place = placeKey(group, groupProps);
    if (groupProps?.value !== undefined) {
      return groupProps.value;
    }
    const { values } = store.get();
    const own = values[`radio:${group}`] ?? (place && values[place]);
    return own ?? groupProps?.defaultValue ?? null;
  }
  function setCheckbox(itemProps, event, reason = "item-press") {
    const next = !checkboxValue(itemProps);
    const details = createDetails({ reason, event }, changeSource(reason, event));
    itemProps.onCheckedChange?.(next, details);
    if (details.canceled) {
      return false;
    }
    const shared = createDetails({ reason, event, value: itemProps.value }, changeSource(reason, event));
    root().options().onCheckedChange?.(next, shared);
    if (shared.canceled) {
      return false;
    }
    if (itemProps.checked === undefined) {
      store.set({ values: { ...store.get().values, [itemProps.value]: next } });
    }
    return true;
  }
  function setRadio(group, value, event, reason = "item-press") {
    const groupProps = props("radio-group", group);
    if (radioValue(group) === value) {
      return false;
    }
    const details = createDetails({ reason, event }, changeSource(reason, event));
    groupProps?.onValueChange?.(value, details);
    if (details.canceled) {
      return false;
    }
    const shared = createDetails({ reason, event, group }, changeSource(reason, event));
    root().options().onValueChange?.(value, shared);
    if (shared.canceled) {
      return false;
    }
    if (groupProps?.value === undefined) {
      const place = placeKey(group, groupProps);
      store.set({
        values: {
          ...store.get().values,
          [`radio:${group}`]: value,
          ...place && { [place]: value }
        }
      });
    }
    return true;
  }
  const api = {
    ...control.api,
    id,
    options,
    getPayload: () => store.get().payload,
    focus: () => focusTrigger(),
    show,
    hide,
    parentMenu: () => parent,
    popupElement: () => popup.element(),
    itemProps: (slot, key) => props(slot, key),
    triggerElement,
    focusTriggerItem,
    checkboxValue,
    radioValue,
    forgetOtherPlace,
    setCheckbox,
    setRadio,
    root,
    treeContains,
    isMounted: () => store.get().mounted,
    modalSetting: () => sheetModal(store.get().presentation, options().modal ?? bar()?.internal.modal(), "pointer"),
    menubar: bar,
    presentation: () => store.get().presentation,
    anchor: (el, setting) => control.anchor() ?? (el ? contentAnchor(el, setting, triggerElement) : triggerElement()),
    action(value, event) {
      const top = root();
      if (value !== undefined) {
        top.runAction(value, event);
      }
      top.hide({ reason: "item-press", event, focus: "unless-moved" });
    },
    runAction: (value, event) => options().onAction?.(value, { event }),
    wait(key, pending, done) {
      const started = session;
      wait(store, key, pending, () => started === session && done());
    },
    isPending: (key) => store.get().pending.includes(key),
    clearError(key) {
      if (store.get().error?.key === key) {
        store.set({ error: null });
      }
    },
    focusTrigger,
    internal: {
      findEntry,
      entryOf,
      children,
      safeArea,
      subscribe: store.subscribe,
      register(el, item) {
        const entry = { ...item, el };
        const remove = entries.add(entry);
        byElement.set(el, entry);
        return () => {
          remove();
          if (byElement.get(el) === entry) {
            byElement.delete(el);
          }
        };
      },
      highlight,
      childOpenChanged(childId, open) {
        if (open) {
          clearTimeout(hoverTimer);
          store.set({ openChild: childId });
        } else if (store.get().openChild === childId) {
          store.set({ openChild: null });
        }
      },
      hoverItem(el, event) {
        if (event.pointerType === "touch") {
          return;
        }
        const moved = pointerX !== event.clientX || pointerY !== event.clientY;
        pointerX = event.clientX;
        pointerY = event.clientY;
        if (!moved && store.get().highlighted !== null) {
          return;
        }
        hover(el, event);
      },
      cancelHoverOpen: () => clearTimeout(hoverTimer),
      trackPointer(event) {
        if (event.pointerType === "touch") {
          return;
        }
        pointerX = event.clientX;
        pointerY = event.clientY;
      },
      popup,
      presentation,
      firstTrigger: kit.internal.firstTrigger,
      layer: () => popup.layer(),
      barArrow,
      barKeydown,
      runPendingFocus,
      onKeyDown,
      pointerPress,
      takeOver: control.takeOver,
      contextOpen,
      consumePressClick() {
        const pressed = pressClick;
        pressClick = false;
        return pressed;
      }
    }
  };
  function hover(el, event) {
    const entry = entryOf(el);
    if (!entry) {
      return;
    }
    const child = openChild();
    if (child && child.triggerElement() !== el) {
      if (safeArea.contains({ x: event.clientX, y: event.clientY }, () => hover(el, event))) {
        return;
      }
      safeArea.stop();
      if (!closes(child, "submenu-switch", event)) {
        return;
      }
    }
    if (store.get().highlighted !== entry.key || document.activeElement !== el) {
      highlight(entry.key);
    }
    clearTimeout(hoverTimer);
    if (entry.openSubmenu && !entry.disabled() && store.get().presentation !== "sheet") {
      hoverTimer = setTimeout(() => !entry.disabled() && entry.openSubmenu("none", "trigger-hover", event), options().delay ?? 100);
    }
  }
  let pressClick = false;
  let openedByHover = false;
  function barArrow(by, event) {
    const result = bar()?.internal.menuArrow(id, by, event);
    if (result === "close") {
      hide({ reason: "escape-key", event });
    }
    return !!result;
  }
  function barKeydown(event, el, key, props2) {
    const focus = bar().internal.triggerKeydown(event, id, el, triggerDisabled(store.get(), props2));
    if (focus) {
      show({ focus, event, trigger: key, payload: props2.payload });
    }
  }
  function pointerPress(trigger, event, key, payload) {
    pressClick = true;
    const { open, trigger: active } = store.get();
    const opening = !open || active !== null && active !== key;
    if (!open) {
      show({ focus: "popup", event, trigger: key, payload });
    } else if (opening) {
      control.takeOver({
        trigger: key,
        payload,
        reason: "trigger-press",
        event
      });
    } else if (!openedByHover) {
      hide({ reason: "trigger-press", event });
    } else {
      requestAnimationFrame(() => {
        const active2 = activeElement(trigger.ownerDocument);
        if (store.get().open && active2 && composedContains(trigger, active2)) {
          highlight(store.get().highlighted);
        }
      });
    }
    openedByHover = false;
    const start = { x: event.clientX, y: event.clientY };
    const off = on(window, "pointerup", (up) => {
      off();
      const target = up.composedPath()[0];
      if (!composedContains(trigger, target)) {
        pressClick = false;
      }
      if (!opening) {
        return;
      }
      const held = up.timeStamp - event.timeStamp >= 200;
      const moved = Math.hypot(up.clientX - start.x, up.clientY - start.y) > 4;
      if (!held || !moved && composedContains(trigger, target)) {
        return;
      }
      const item = composedClosest(target, itemSelector);
      const entry = item && findEntry(item);
      if (entry && !entry.entry.disabled() && !entry.entry.openSubmenu) {
        entry.entry.activate(up);
      } else if (!item && !composedContains(trigger, target) && !root().treeContains(target)) {
        hide({ reason: "trigger-release", event: up, focus: false });
      }
    });
  }
  function contextOpen(at, {
    event,
    by,
    key,
    payload
  }) {
    if (store.get().open) {
      control.takeOver({
        trigger: key,
        payload,
        anchor: at,
        reason: "trigger-press",
        event
      });
      if (by === "keyboard") {
        show({ focus: "first", event });
      }
      return;
    }
    show({
      focus: by === "keyboard" ? "first" : "popup",
      event,
      by,
      anchor: at,
      trigger: key,
      payload
    });
  }
  function findEntry(el) {
    const entry = entryOf(el);
    if (entry) {
      return { entry };
    }
    for (const child of children) {
      const found = child.internal.findEntry(el);
      if (found) {
        return found;
      }
    }
  }
  function treeContains(target) {
    const el = popup.element() ?? element("content");
    if (el && composedContains(el, target)) {
      return true;
    }
    return [...children].some((child) => child.treeContains(target));
  }
  function shownEntries() {
    const list = entries.list();
    const el = popup.element();
    return el && rendered(el) ? list.filter((entry) => rendered(entry.el)) : list;
  }
  function runPendingFocus() {
    const focus = pendingFocus;
    pendingFocus = "none";
    const list = shownEntries();
    if (focus === "first" && list.length) {
      highlight(list[0].key, { scroll: true });
    } else if (focus === "last" && list.length) {
      highlight(list.at(-1).key, { scroll: true });
    } else if (focus === "popup") {
      return popup.element();
    }
  }
  function onKeyDown(event) {
    const target = event.target;
    if (target.closest('[role="menu"]') !== popup.element()) {
      return;
    }
    const list = shownEntries();
    const focused = entryOf(document.activeElement);
    const currentKey = focused?.key ?? store.get().highlighted;
    const index = list.findIndex((entry) => entry.key === currentKey);
    const current = list[index];
    const loop = options().loop ?? true;
    const move = (next) => {
      event.preventDefault();
      if (!list.length) {
        return;
      }
      const clamped = loop ? (next + list.length) % list.length : Math.max(0, Math.min(list.length - 1, next));
      highlight(list[clamped].key, { scroll: true });
    };
    const rtl = isRTL(popup.element());
    const key = rtl && event.key === "ArrowRight" ? "ArrowLeft" : rtl && event.key === "ArrowLeft" ? "ArrowRight" : event.key;
    switch (key) {
      case "ArrowDown":
        return move(index === -1 ? 0 : index + 1);
      case "ArrowUp":
        return move(index === -1 ? list.length - 1 : index - 1);
      case "Home":
      case "PageUp":
        return move(0);
      case "End":
      case "PageDown":
        return move(list.length - 1);
      case "ArrowRight":
        if (current?.openSubmenu && !current.disabled()) {
          event.preventDefault();
          current.openSubmenu("first", "trigger-press", event);
        } else if (root().internal.barArrow(1, event)) {
          event.preventDefault();
        }
        return;
      case "ArrowLeft":
        if (parent) {
          event.preventDefault();
          hide({ reason: "escape-key", event, focus: false });
          focusTriggerItem();
        } else if (barArrow(-1, event)) {
          event.preventDefault();
        }
        return;
      case "Escape": {
        event.preventDefault();
        const child = openChild();
        if (child) {
          child.hide({ reason: "escape-key", event, focus: false });
          return;
        }
        if (parent) {
          hide({ reason: "escape-key", event, focus: false });
          focusTriggerItem();
        } else {
          hide({ reason: "escape-key", event });
        }
        return;
      }
      case "Tab":
        return popup.keydown(event);
      case "Enter":
      case " ": {
        if (event.key === " " && typeahead.active()) {
          const found = typeahead(" ", list.map((entry) => entry.label()), index);
          if (found !== -1) {
            event.preventDefault();
            highlight(list[found].key, { scroll: true });
            return;
          }
          typeahead.reset();
        }
        if (!current || current.disabled() || current.openSubmenu || current.el.matches("a[href]")) {
          event.preventDefault();
          if (!current || current.disabled()) {
            return;
          }
          const el = current.el;
          if (current.openSubmenu) {
            current.openSubmenu("first", "trigger-press", event);
          } else {
            withSource(sourceOf(event), () => el.click());
          }
          return;
        }
        current.activate(event);
        event.preventDefault();
        return;
      }
    }
    if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      const found = typeahead(event.key, list.map((entry) => entry.label()), index);
      if (found !== -1) {
        event.preventDefault();
        highlight(list[found].key, { scroll: true });
      }
    }
  }
  return api;
}
var rendered = (el) => !el.closest("[inert]") && (el.checkVisibility?.({ visibilityProperty: true }) ?? !el.closest("[hidden]"));
var menuApi = menuApiBody;
var triggerDisabled = (state, props) => !!props.disabled || state.barDisabled;

// node_modules/@ui-sdk/core/dist/components/menu/menu-parts.js
init_dev_stub();

// node_modules/@ui-sdk/core/dist/foundation/platform/button.js
function buttonElement(el) {
  if (el.tagName === "BUTTON") {
    return "button";
  }
  if (el.matches("a[href]")) {
    return "link";
  }
  return "other";
}
function buttonElementAttrs(element, options) {
  const native = element === "button";
  const unknown = element === "unknown";
  const mayBeNative = native || unknown;
  const unfocusable = options.disabled && !options.focusable;
  const leavesTabOrder = unfocusable && !mayBeNative;
  const defaultTabindex = leavesTabOrder ? "-1" : element === "other" ? "0" : undefined;
  return {
    type: mayBeNative ? options.type : undefined,
    disabled: mayBeNative && unfocusable ? "" : undefined,
    "aria-disabled": options.disabled && (unknown || !(native && unfocusable)) ? "true" : undefined,
    tabindex: options.tabindex ?? defaultTabindex
  };
}
function opensElsewhere(event, el) {
  if (!event || !el || !(event instanceof MouseEvent) || !el.matches("a[href]")) {
    return false;
  }
  const target = el.getAttribute("target");
  return event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0 || el.hasAttribute("download") || !!target && target !== "_self";
}

// node_modules/@ui-sdk/core/dist/components/menu/menu-parts.js
init_env();
init_presence();
init_events();
init_part();

// node_modules/@ui-sdk/core/dist/foundation/shortcuts/shortcut-slot.js
function shortcutText(shortcut, apple) {
  return shortcut ? formatShortcut(shortcut, apple) : "";
}
function adoptPlatform(store) {
  queueMicrotask(() => store.get().apple !== isApple() && store.set({ apple: isApple() }));
}
function bindPartShortcut(keys, handler, options, onProps, store) {
  let current;
  let off;
  const update = () => {
    const next = keys() || undefined;
    if (next === current) {
      return;
    }
    off?.();
    current = next;
    if (next) {
      if (store) {
        adoptPlatform(store);
      }
      off = shortcuts.register(next, handler, options);
    } else {
      off = undefined;
    }
  };
  update();
  const unwatch = onProps(update);
  return () => {
    unwatch();
    off?.();
  };
}
function shortcutSlot(slot, inherited) {
  return slot({
    props: { shortcut: "string" },
    state: (state, part) => ({
      text: shortcutText(part.props.shortcut ?? inherited(state), state.apple)
    }),
    attrs: () => ({ "aria-hidden": "true", translate: "no" }),
    asleep(el, part) {
      const { store, props } = part;
      adoptPlatform(store);
      if (el.childNodes.length) {
        return;
      }
      const write = () => {
        const state = store.get();
        el.textContent = shortcutText(props.shortcut ?? inherited(state, el, part), state.apple);
      };
      write();
      const off = store.subscribe(write);
      return () => {
        off();
        el.textContent = "";
      };
    }
  });
}

// node_modules/@ui-sdk/core/dist/components/menu/menu-parts.js
init_selects();
var menuGroupLabelledBy = (state, id, group) => state.groupLabels.includes(group) ? `${id}-label-${idPart(group)}` : undefined;
var inMenubar = (state, part) => state.barred ? part.api.menubar() : undefined;
var firstTrigger = (state, part) => state.trigger === null ? firstAsleep(part, "trigger") ?? part.api.internal.firstTrigger() : undefined;
var namedByTrigger = (state, nested) => nested || (state.trigger === null ? state.triggers.length > 0 : state.triggers.includes(state.trigger));
var triggerElement = (state, key) => state.triggerElements[key] ?? "button";
var unreadByItems = {
  open: [],
  mounted: [],
  presentation: [],
  openChild: [],
  trigger: [],
  payload: [],
  barStop: [],
  barDisabled: [],
  groupLabels: [],
  triggers: [],
  triggerElements: [],
  shortcutItems: []
};
var menuKeys = Object.keys({
  nested: 0,
  barred: 0,
  open: 0,
  mounted: 0,
  highlighted: 0,
  values: 0,
  presentation: 0,
  openChild: 0,
  apple: 0,
  trigger: 0,
  payload: 0,
  barStop: 0,
  barDisabled: 0,
  groupLabels: 0,
  triggers: 0,
  triggerElements: 0,
  shortcutItems: 0,
  pending: 0,
  error: 0
});
var unreadBesides = (...read) => Object.fromEntries(menuKeys.filter((key) => !read.includes(key)).map((key) => [key, []]));
var menuSlots = (slot) => ({
  trigger: slot({
    props: {
      id: "id",
      disabled: "boolean",
      focusableWhenDisabled: "boolean",
      payload: "value",
      shortcut: "string"
    },
    selects: selects({
      values: [],
      presentation: [],
      openChild: [],
      payload: [],
      groupLabels: [],
      triggers: [],
      shortcutItems: [],
      apple: ({ props }) => props.shortcut ? [true, false] : [],
      triggerElements: ({ key }) => [key]
    }),
    role: (state, part) => {
      if (state.nested || inMenubar(state, part)) {
        return "menuitem";
      }
      return triggerElement(state, part.key) === "other" ? "button" : undefined;
    },
    roles: ["menuitem", "button"],
    focus: "roving",
    state: (state, { key, props }) => ({
      open: state.open && (state.nested || state.trigger === null || state.trigger === key),
      disabled: triggerDisabled(state, props)
    }),
    attrs: (state, part) => {
      const { id, key, props } = part;
      if (state.nested) {
        return {
          ...popupTriggerAttrs({ ...state, trigger: null }, id, "menu"),
          tabindex: "-1",
          "aria-disabled": props.disabled ? "true" : undefined,
          "data-disabled": props.disabled ? "" : undefined
        };
      }
      const menubar = inMenubar(state, part);
      if (menubar) {
        const disabled = triggerDisabled(state, props);
        const stop = state.barStop ?? menubar.internal.isStop(id, !disabled);
        return {
          ...popupTriggerAttrs(state, id, "menu", key, firstTrigger(state, part)),
          type: "button",
          tabindex: stop ? "0" : "-1",
          "aria-disabled": disabled ? "true" : undefined,
          "data-disabled": disabled ? "" : undefined,
          "aria-keyshortcuts": props.shortcut ? ariaKeyshortcuts(props.shortcut, state.apple) : undefined
        };
      }
      return {
        ...popupTriggerAttrs(state, id, "menu", key, firstTrigger(state, part)),
        ...buttonElementAttrs(triggerElement(state, key), {
          type: "button",
          disabled: !!props.disabled,
          focusable: !!props.focusableWhenDisabled
        }),
        "data-disabled": props.disabled ? "" : undefined,
        "aria-keyshortcuts": props.shortcut ? ariaKeyshortcuts(props.shortcut, state.apple) : undefined
      };
    },
    on: {
      keydown(event, { api, el, key, props }) {
        if (api.root() !== api) {
          return;
        }
        if (api.menubar()) {
          return api.internal.barKeydown(event, el, key, props);
        }
        if (props.disabled) {
          return;
        }
        const native = el.tagName === "BUTTON";
        const payload = props.payload;
        if (event.key === "ArrowDown" || !native && (event.key === "Enter" || event.key === " ")) {
          event.preventDefault();
          api.show({ focus: "first", event, trigger: key, payload });
        } else if (event.key === "ArrowUp") {
          event.preventDefault();
          api.show({ focus: "last", event, trigger: key, payload });
        }
      },
      pointerdown(event, { api, el, key, props, store }) {
        if (api.root() !== api || event.button !== 0 || event.pointerType === "touch") {
          return;
        }
        if (triggerDisabled(store.get(), props)) {
          return;
        }
        api.internal.pointerPress(el, event, key, props.payload);
      },
      pointermove(event, context) {
        if (isAsleep(context)) {
          return;
        }
        const { api, el, id } = context;
        api.parentMenu()?.internal.hoverItem(el, event);
        api.menubar()?.internal.hoverMove(id, event);
      },
      pointerenter(event, context) {
        if (isAsleep(context)) {
          return;
        }
        context.api.menubar()?.internal.hover(context.id, event);
      },
      pointerleave(event, context) {
        if (isAsleep(context) || event.pointerType === "touch") {
          return;
        }
        const { api, id } = context;
        const popup = api.popupElement();
        api.menubar()?.internal.leave(id, event, popup);
        if (api.isOpen() && popup) {
          api.parentMenu()?.internal.safeArea.start({ x: event.clientX, y: event.clientY }, popup);
        } else {
          api.parentMenu()?.internal.cancelHoverOpen();
        }
      }
    },
    press({ api, key, props, el, store }, event) {
      if (api.root() !== api) {
        if (props.disabled || el?.getAttribute("aria-disabled") === "true") {
          return;
        }
        if (!api.isOpen()) {
          api.show({
            focus: event?.detail === 0 ? "first" : "none",
            event,
            reason: "trigger-press"
          });
          return;
        }
        if (api.presentation() !== "sheet") {
          return;
        }
        api.hide({ reason: "trigger-press", event, focus: false });
        api.focusTriggerItem();
        return;
      }
      if (triggerDisabled(store.get(), props) || api.internal.consumePressClick()) {
        return;
      }
      const active = store.get().trigger;
      if (api.isOpen() && active !== null && active !== key) {
        return api.internal.takeOver({
          trigger: key,
          payload: props.payload,
          reason: "trigger-press",
          event
        });
      }
      if (api.isOpen()) {
        api.hide({ reason: "trigger-press", event });
      } else {
        api.show({
          focus: "first",
          event,
          reason: "trigger-press",
          trigger: key,
          payload: props.payload
        });
      }
    },
    asleep(el, part) {
      const { store, key, id } = part;
      checkName(el, "The trigger", { component: "menu", id });
      trackInput();
      const state = store.get();
      if (state.nested) {
        return;
      }
      const change = {};
      if (state.trigger === null) {
        change.trigger = key;
      }
      const element = buttonElement(el);
      if (!inMenubar(state, part) && triggerElement(state, key) !== element) {
        change.triggerElements = { ...state.triggerElements, [key]: element };
      }
      if (change.trigger !== undefined || change.triggerElements) {
        store.set(change);
      }
      if (store.get().trigger === key && !el.hasAttribute("id")) {
        el.id = `${id}-trigger`;
      }
      const cleanups = [
        keyWhileBound(store, "triggers", key),
        bindPartShortcut(() => part.props.shortcut, (event) => {
          if (triggerDisabled(store.get(), part.props)) {
            return;
          }
          const api = awake(part);
          if (api.isOpen()) {
            api.hide({ reason: "shortcut", event });
          } else {
            api.show({
              focus: "first",
              event,
              trigger: key,
              payload: part.props.payload,
              reason: "shortcut"
            });
          }
        }, { layer: el }, (listener) => onProps(part, listener), store),
        bindItemShortcuts(store, el, (value, event) => awake(part).runAction(value, event)),
        () => {
          if (store.get().trigger === key && !store.get().open) {
            store.set({ trigger: null });
          }
          setTimeout(() => {
            const api = part.api;
            if (store.get().trigger === key && api?.isOpen() && api.popupElement() && !api.triggerElement()) {
              api.hide({ reason: "imperative" });
            }
          });
        }
      ];
      return () => cleanups.forEach((cleanup) => cleanup());
    },
    bind(el, { api, store, key, id }) {
      const parentMenu = api.parentMenu();
      if (parentMenu) {
        return parentMenu.internal.register(el, {
          key: el.id,
          kind: "submenu",
          label: () => labelOf(el),
          disabled: () => !!api.itemProps("trigger", key)?.disabled || el.getAttribute("aria-disabled") === "true",
          activate: (event) => api.show({ focus: "first", event, reason: "trigger-press" }),
          openSubmenu: (focus, reason, event) => api.show({ focus, reason, event })
        });
      }
      const menubar = api.menubar();
      if (!menubar) {
        return;
      }
      const latest = () => api.itemProps("trigger", key) ?? {};
      const follow = () => {
        const stop = menubar.internal.stop();
        store.set({
          barStop: stop === null ? store.get().barStop : stop === id,
          barDisabled: menubar.internal.disabled()
        });
      };
      const cleanups = [
        menubar.internal.join(id, el, {
          isOpen: api.isOpen,
          disabled: () => triggerDisabled(store.get(), latest()),
          open: (options) => api.show({ ...options, trigger: key, payload: latest().payload }),
          close: (options) => api.hide(options)
        }),
        menubar.internal.subscribe(follow)
      ];
      follow();
      return () => cleanups.forEach((cleanup) => cleanup());
    }
  }),
  content: slot({
    props: {
      side: "string",
      align: "string",
      sideOffset: "number",
      alignOffset: "number",
      collisionPadding: "number",
      arrowPadding: "number",
      container: "value",
      anchor: "string",
      finalFocus: "string",
      keepMounted: "boolean"
    },
    selects: selects(unreadBesides("open", "mounted", "nested", "presentation", "payload", "trigger", "triggers")),
    connect: registerPopupElement,
    role: "menu",
    keys: [
      "ArrowDown",
      "ArrowUp",
      "ArrowRight",
      "ArrowLeft",
      "Home",
      "End",
      "PageUp",
      "PageDown",
      "Enter",
      " ",
      "Escape",
      "Tab",
      "typeahead"
    ],
    state: (state, part) => ({
      open: state.open,
      nested: state.nested,
      presentation: state.presentation,
      payload: state.nested ? part.api.root().getPayload() : state.payload
    }),
    present: (state, { props }) => state.mounted || !!props.keepMounted,
    attrs: (state, { id }) => ({
      ...popupContentAttrs(state, id),
      "aria-labelledby": namedByTrigger(state, state.nested) ? `${id}-trigger` : undefined,
      "data-presentation": state.presentation,
      "data-nested": state.nested ? "" : undefined
    }),
    on: {
      keydown: (event, { api }) => api.internal.onKeyDown(event),
      focusin(event, { api, store }) {
        const entry = api.internal.entryOf(event.target);
        if (entry && store.get().highlighted !== entry.key) {
          store.set({ highlighted: entry.key });
        }
      },
      pointermove: (event, { api }) => api.internal.trackPointer(event),
      pointerenter(event, { api }) {
        api.parentMenu()?.internal.safeArea.stop();
        api.menubar()?.internal.enterMenu();
      },
      pointerleave(event, { api, store, el }) {
        if (event.pointerType === "touch") {
          return;
        }
        const target = event.relatedTarget;
        if (target && el.contains(target)) {
          return;
        }
        if (api.internal.children.size && [...api.internal.children].some((child) => child.isOpen())) {
          return;
        }
        if (store.get().highlighted !== null) {
          api.internal.highlight(null);
        }
      }
    },
    bind(el, part) {
      const { api, key, props: initial, store } = part;
      adoptPlatform(store);
      const parentMenu = api.parentMenu();
      const props = () => api.itemProps("content", key) ?? initial;
      let firstItem;
      return api.internal.presentation.bind(el, {
        anchor: () => api.anchor(el, props().anchor),
        position: () => {
          const trigger = api.triggerElement();
          firstItem ??= parentMenu ? firstItemOffset(el) : 0;
          const latest = props();
          return placementOptions(latest, {
            side: latest.side ?? (parentMenu || api.menubar()?.internal.orientation() === "vertical" ? isRTL(trigger) ? "left" : "right" : "bottom"),
            align: "start",
            sideOffset: parentMenu ? 0 : 4,
            alignOffset: -firstItem
          });
        },
        rendered: (listener) => onProps(part, listener),
        initialFocus: api.internal.runPendingFocus,
        drillIn: parentMenu && (() => [parentMenu.popupElement(), api.triggerElement()])
      });
    }
  }),
  viewport: slot({
    selects: selects(unreadBesides("presentation", "nested")),
    present: (state) => state.presentation === "sheet" && !state.nested
  }),
  item: slot({
    props: {
      id: "id",
      value: "string",
      label: "string",
      disabled: "boolean",
      destructive: "boolean",
      shortcut: "string",
      closeOnSelect: "boolean",
      onSelect: "action"
    },
    selects: selects({
      ...unreadByItems,
      highlighted: ({ key }) => [key],
      pending: ({ key }) => [key],
      values: []
    }),
    role: "menuitem",
    focus: "roving",
    state: (state, { key, props }) => ({
      highlighted: state.highlighted === key,
      disabled: !!props.disabled,
      pending: state.pending.includes(key),
      error: state.error?.key === key ? state.error.reason : undefined
    }),
    attrs: (state, { id, key, props }) => ({
      id: `${id}-item-${idPart(key)}`,
      tabindex: "-1",
      "aria-disabled": props.disabled || state.pending.includes(key) ? "true" : undefined,
      "aria-busy": state.pending.includes(key) ? "true" : undefined,
      "data-disabled": props.disabled ? "" : undefined,
      "data-pending": state.pending.includes(key) ? "" : undefined,
      "data-destructive": props.destructive ? "" : undefined,
      "aria-keyshortcuts": props.shortcut ? ariaKeyshortcuts(props.shortcut, state.apple) : undefined
    }),
    on: {
      pointermove: (event, { api, el }) => api.internal.hoverItem(el, event)
    },
    press: ({ api, key, props }, event) => activateItem(api, key, props, event),
    bind(el, { api, key, props, id }) {
      if (dev && !props.label && !labelOf(el).trim()) {
        warn("An item has no text. Pass a label so typeahead can find it.", {
          component: "menu",
          id
        });
      }
      const current = () => api.itemProps("item", key) ?? props;
      const cleanups = [
        on(el, "click", (event) => linkClick(api, key, current, el, event)),
        api.internal.register(el, {
          key,
          kind: "item",
          label: () => current().label ?? labelOf(el),
          disabled: () => el.getAttribute("aria-disabled") === "true",
          activate: (event) => activateItem(api, key, current(), event)
        })
      ];
      return () => cleanups.forEach((cleanup) => cleanup());
    }
  }),
  group: slot({
    props: { id: "id" },
    selects: selects(unreadBesides("groupLabels")),
    role: "group",
    attrs: (state, { id, key }) => ({
      "aria-labelledby": menuGroupLabelledBy(state, id, key)
    })
  }),
  "group-label": slot({
    props: { group: "string" },
    selects: selects(unreadBesides()),
    attrs: (state, { id, props }) => ({
      id: `${id}-label-${idPart(props.group ?? "")}`
    }),
    bind: (el, { store, props }) => keyWhileBound(store, "groupLabels", props.group)
  }),
  separator: slot({
    selects: selects(unreadBesides()),
    role: "separator",
    attrs: () => ({ "aria-orientation": "horizontal" })
  }),
  shortcut: slot({
    selects: selects({ values: [] }),
    attrs: () => ({ "aria-hidden": "true", translate: "no" })
  })
});
var menuSlot = (definition) => definition;
var menuCheckable = /* @__PURE__ */ (() => ({
  slots: {
    "checkbox-item": menuSlot({
      props: {
        value: "string",
        label: "string",
        disabled: "boolean",
        checked: "boolean",
        defaultChecked: "boolean",
        onCheckedChange: "callback",
        closeOnSelect: "boolean"
      },
      selects: selects({
        ...unreadByItems,
        highlighted: ({ key }) => [key],
        values: ({ props }) => [props.value]
      }),
      role: "menuitemcheckbox",
      focus: "roving",
      state: (state, { key, props, api }) => ({
        highlighted: state.highlighted === key,
        disabled: !!props.disabled,
        checked: api.checkboxValue(props)
      }),
      attrs: (state, { id, key, props, api }) => {
        const checked = api.checkboxValue(props);
        return {
          id: `${id}-item-${idPart(key)}`,
          tabindex: "-1",
          "aria-checked": String(checked),
          "aria-disabled": props.disabled ? "true" : undefined,
          "data-disabled": props.disabled ? "" : undefined,
          ...checkedAttrs(checked)
        };
      },
      on: {
        pointermove: (event, { api, el }) => api.internal.hoverItem(el, event)
      },
      press: ({ api, props }, event) => toggleCheckbox(api, props, event),
      bind(el, { api, key, props }) {
        return api.internal.register(el, {
          key,
          kind: "checkbox",
          label: () => (api.itemProps("checkbox-item", key) ?? props).label ?? labelOf(el),
          disabled: () => el.getAttribute("aria-disabled") === "true",
          activate: (event) => toggleCheckbox(api, api.itemProps("checkbox-item", key) ?? props, event)
        });
      }
    }),
    "radio-group": menuSlot({
      props: {
        name: "id",
        unnamed: "boolean",
        value: "string",
        defaultValue: "string",
        onValueChange: "callback"
      },
      selects: selects({
        ...unreadBesides("groupLabels"),
        values: ({ props }) => [`radio:${props.name}`]
      }),
      role: "group",
      state: (state, { props, api }) => ({ value: api.radioValue(props.name) }),
      attrs: (state, { id, props }) => ({
        "aria-labelledby": menuGroupLabelledBy(state, id, props.name)
      }),
      bind(el, { api, props }) {
        queueMicrotask(() => api.forgetOtherPlace(props.name));
      }
    }),
    "radio-item": menuSlot({
      props: {
        group: { kind: "string", from: "radio-group.name" },
        value: "string",
        label: "string",
        disabled: "boolean",
        closeOnSelect: "boolean"
      },
      selects: selects({
        ...unreadByItems,
        highlighted: ({ key, props }) => [`${props.group}:${key}`],
        values: ({ props }) => [`radio:${props.group}`]
      }),
      role: "menuitemradio",
      focus: "roving",
      state: (state, { key, props, api }) => ({
        highlighted: state.highlighted === `${props.group}:${key}`,
        disabled: !!props.disabled,
        checked: api.radioValue(props.group) === props.value
      }),
      attrs: (state, { id, key, props, api }) => {
        const checked = api.radioValue(props.group) === props.value;
        return {
          id: `${id}-item-${idPart(props.group ?? "")}-${idPart(key)}`,
          tabindex: "-1",
          "aria-checked": String(checked),
          "aria-disabled": props.disabled ? "true" : undefined,
          "data-disabled": props.disabled ? "" : undefined,
          ...checkedAttrs(checked)
        };
      },
      on: {
        pointermove: (event, { api, el }) => api.internal.hoverItem(el, event)
      },
      press: ({ api, props }, event) => selectRadio(api, props, event),
      bind(el, { api, key, props }) {
        return api.internal.register(el, {
          key: `${props.group}:${key}`,
          kind: "radio",
          label: () => (api.itemProps("radio-item", key) ?? props).label ?? labelOf(el),
          disabled: () => el.getAttribute("aria-disabled") === "true",
          activate: (event) => selectRadio(api, api.itemProps("radio-item", key) ?? props, event)
        });
      }
    }),
    "item-indicator": menuSlot({
      props: {
        id: "id",
        item: "string",
        itemKey: "string",
        group: "string",
        keepMounted: "boolean"
      },
      selects: selects({
        ...unreadBesides(),
        values: ({ props, api }) => [indicatorEntry(api, props)]
      }),
      present: (state, { props, api }) => !!props.keepMounted || indicatorState(api, props).checked,
      state: (state, { props, api }) => indicatorState(api, props),
      attrs: (state, { props, api }) => {
        const { checked, disabled } = indicatorState(api, props);
        return {
          "aria-hidden": "true",
          ...checkedAttrs(checked),
          "data-disabled": disabled ? "" : undefined
        };
      },
      bind: (el, { api, props }) => indicatorState(api, props).checked ? animateEntering(el) : undefined
    })
  }
}))();
function indicatorEntry(api, props) {
  if (props.item === "checkbox-item") {
    return props.itemKey;
  }
  const item = api.itemProps(props.item, props.itemKey);
  return `radio:${props.group ?? item?.group}`;
}
function indicatorState(api, props) {
  const item = api.itemProps(props.item, props.itemKey);
  if (!item) {
    return { checked: false, disabled: false };
  }
  const checked = props.item === "checkbox-item" ? api.checkboxValue(item) : api.radioValue(props.group ?? item.group) === item.value;
  return { checked, disabled: !!item.disabled };
}
function firstItemOffset(el) {
  const style = getComputedStyle(el);
  return (parseFloat(style.paddingTop) || 0) + (parseFloat(style.borderTopWidth) || 0);
}
var taken = /* @__PURE__ */ new WeakSet;
function activateItem(api, key, props, event, selection = event ?? selectEvent()) {
  if (props.disabled || api.isPending(key)) {
    return;
  }
  if (event) {
    taken.add(event);
  }
  api.clearError(key);
  const results = [props.onSelect?.(selection)];
  const prevented = selection.defaultPrevented;
  if (!prevented && props.value !== undefined) {
    results.push(api.root().runAction(props.value, event));
  }
  const closes = !prevented && props.closeOnSelect !== false;
  const pending = results.filter(isPromise);
  if (pending.length) {
    api.wait(key, Promise.all(pending), () => closes && api.action(undefined, event));
  } else if (closes) {
    api.action(undefined, event);
  }
}
function linkClick(api, key, props, el, event) {
  if (!el.matches("a[href]") || opensElsewhere(event, el)) {
    return;
  }
  const done = (last) => {
    if (last === event && event.defaultPrevented && !taken.has(event)) {
      activateItem(api, key, props(), event, selectEvent());
    }
  };
  el.ownerDocument.defaultView?.addEventListener("click", done, { once: true });
}
function toggleCheckbox(api, props, event) {
  if (props.disabled) {
    return;
  }
  if (api.setCheckbox(props, event) && props.closeOnSelect) {
    api.action(undefined, event);
  }
}
function selectRadio(api, props, event) {
  if (props.disabled) {
    return;
  }
  const group = props.group;
  const chosen = api.radioValue(group) === props.value || api.setRadio(group, props.value, event);
  if (chosen && props.closeOnSelect) {
    api.action(undefined, event);
  }
}

// node_modules/@ui-sdk/core/dist/components/menu/menu.js
var menuPrimitive = /* @__PURE__ */ definePrimitive({
  name: "menu",
  options: {
    container: "value",
    open: "boolean",
    defaultOpen: "boolean",
    onOpenChange: "callback",
    onOpenChangeComplete: "callback",
    onPayloadChange: "callback",
    onAction: "action",
    pendingAnnouncement: "string",
    onCheckedChange: "callback",
    onValueChange: "callback",
    items: "value",
    itemShortcuts: "boolean",
    loop: "boolean",
    delay: "number",
    presentation: "string",
    controller: "value",
    modal: pointerModalAttribute,
    dismissible: "boolean",
    onDismissAttempt: "callback",
    parent: "value",
    menubar: "value"
  },
  state: (options) => ({
    nested: !!options.parent,
    barred: !options.parent && !!options.menubar,
    open: options.defaultOpen ?? false,
    mounted: options.open ?? options.defaultOpen ?? false,
    highlighted: null,
    values: {},
    presentation: "popover",
    openChild: null,
    apple: initialApple(),
    trigger: null,
    payload: undefined,
    barStop: null,
    barDisabled: !options.parent && !!options.menubar?.()?.internal.disabled(),
    groupLabels: [],
    triggers: [],
    triggerElements: {},
    shortcutItems: undefined,
    pending: [],
    error: null
  }),
  live: ["highlighted", "shortcutItems"],
  asleep: (options) => options.open === undefined && !options.defaultOpen && !options.controller && !options.parent && !options.menubar,
  sync: (options) => ({
    shortcutItems: options.itemShortcuts === false ? undefined : options.items,
    ...options.open === undefined ? {} : { open: options.open }
  }),
  api: (context) => {
    const api = menuApi(context);
    const parent = context.options().parent;
    parent?.internal.children.add(api);
    context.onDestroy(() => parent?.internal.children.delete(api));
    return api;
  },
  slots: menuSlots,
  agent: { actions: ["setOpen"] }
});
var menu = menuPrimitive;

// node_modules/@ui-sdk/solid/dist/menubar-context.js
var MenubarContext = createContext2(null);

// node_modules/@ui-sdk/core/dist/foundation/kernel/controlled-lists.js
init_store();
var keysByPrimitive = /* @__PURE__ */ new WeakMap;
function keysOf3(primitive) {
  let keys = keysByPrimitive.get(primitive);
  if (keys) {
    return keys;
  }
  const options = schemaOf(primitive).options;
  const controlled = Object.keys(options).filter((key) => (defaultName(key) in options) || (callbackName(key, "Change") in options));
  const defaults = new Set(controlled.map(defaultName));
  const data = Object.keys(options).filter((key) => {
    const spec = options[key];
    const kind = typeof spec === "object" ? spec.kind : spec;
    return (kind === "value" || kind === "list") && !controlled.includes(key) && !defaults.has(key);
  });
  keys = { controlled, data };
  keysByPrimitive.set(primitive, keys);
  return keys;
}
function readAll(value, path) {
  if (typeof value !== "object" || value === null || path.includes(value)) {
    return;
  }
  path.push(value);
  if (Array.isArray(value)) {
    for (let index = 0;index < value.length; index++) {
      readAll(value[index], path);
    }
  } else if (isPlainObject(value)) {
    for (const key in value) {
      readAll(value[key], path);
    }
  }
  path.pop();
}
function trackList(list, memo) {
  let read = false;
  return memo(() => {
    readAll(list, []);
    if (!read) {
      read = true;
      return list;
    }
    return markChangedInPlace([...list]);
  });
}
function createListSnapshots(primitive, memo) {
  const keys = keysOf3(primitive);
  if (!keys.controlled.length && !keys.data.length) {
    return (options) => options;
  }
  let snapshots;
  let trackers;
  return (options) => {
    const given = options;
    let swapped;
    for (const key of keys.controlled) {
      const list = given[key];
      if (!Array.isArray(list)) {
        continue;
      }
      const items = [...list];
      snapshots ??= {};
      let snapshot = snapshots[key];
      if (!snapshot || !sameValue(snapshot, items)) {
        snapshots[key] = snapshot = items;
      }
      swapped ??= { ...given };
      swapped[key] = snapshot;
    }
    for (const key of keys.data) {
      const list = given[key];
      if (!Array.isArray(list)) {
        if (trackers && key in trackers) {
          delete trackers[key];
        }
        continue;
      }
      trackers ??= {};
      let tracker = trackers[key];
      if (tracker?.list !== list) {
        trackers[key] = tracker = { list, handed: trackList(list, memo) };
      }
      const handed = tracker.handed();
      if (handed === list) {
        continue;
      }
      swapped ??= { ...given };
      swapped[key] = handed;
    }
    return swapped ?? options;
  };
}

// node_modules/@ui-sdk/core/dist/renderer.js
init_part();
init_store();

// node_modules/@ui-sdk/core/dist/foundation/number/format.js
var formatters = /* @__PURE__ */ new Map;
function numberFormatter(locale, options = {}) {
  const key = `${locale ?? ""}|${JSON.stringify(options)}`;
  let formatter = formatters.get(key);
  if (!formatter) {
    formatter = new Intl.NumberFormat(locale, options);
    formatters.set(key, formatter);
  }
  return formatter;
}
function formatNumber(value, locale, format) {
  if (value === null || !Number.isFinite(value)) {
    return "";
  }
  if (typeof format === "function") {
    return format(value);
  }
  const formatter = numberFormatter(locale, format);
  const text = formatter.format(value);
  if (value < 0 && !formatter.formatToParts(value).some((part) => part.type === "integer")) {
    const parts = formatter.formatToParts(-3);
    const sign = parts.findIndex((part) => part.type === "minusSign");
    return `${parts.slice(0, sign + 1).map((part) => part.value).join("")}${text}`;
  }
  return text;
}

// node_modules/@ui-sdk/solid/dist/use-primitive.js
var eventProps = {
  beforeinput: "onBeforeInput",
  beforematch: "onBeforeMatch",
  blur: "onBlur",
  change: "onChange",
  click: "onClick",
  contextmenu: "onContextMenu",
  copy: "onCopy",
  cut: "onCut",
  dblclick: "onDblClick",
  drop: "onDrop",
  error: "onError",
  focus: "onFocus",
  focusin: "onFocusIn",
  focusout: "onFocusOut",
  input: "onInput",
  invalid: "onInvalid",
  keydown: "onKeyDown",
  keyup: "onKeyUp",
  load: "onLoad",
  mousedown: "onMouseDown",
  paste: "onPaste",
  pointerdown: "onPointerDown",
  pointerenter: "onPointerEnter",
  pointerleave: "onPointerLeave",
  pointermove: "onPointerMove",
  pointerup: "onPointerUp",
  reset: "onReset",
  scroll: "onScroll",
  select: "onSelect",
  submit: "onSubmit",
  toggle: "onToggle",
  wheel: "onWheel"
};
var propOf = (type) => eventProps[type] ?? `on${type[0].toUpperCase()}${type.slice(1)}`;
function callHandler(handler, event, ...extra) {
  if (Array.isArray(handler)) {
    return handler[0](handler[1], event, ...extra);
  }
  if (typeof handler === "function") {
    return handler(event, ...extra);
  }
}
var booleans = /* @__PURE__ */ new Set([
  "hidden",
  "disabled",
  "readonly",
  "required",
  "inert",
  "multiple"
]);
function toSolidProps(attrs) {
  let needsCopy = false;
  for (const name in attrs) {
    if (attrs[name] === undefined || name === "checked" || name === "style") {
      needsCopy = true;
      break;
    }
  }
  if (!needsCopy) {
    return attrs;
  }
  const props = {};
  for (const name in attrs) {
    const value = attrs[name];
    if (value === undefined) {
      continue;
    }
    if (name === "checked") {
      props[isServer ? "checked" : "defaultChecked"] = true;
    } else if (name === "style") {
      props.style = styleObject(value);
    } else {
      props[name] = value;
    }
  }
  return props;
}
function styleObject(css) {
  const style = {};
  for (const declaration of css.split(";")) {
    const index = declaration.indexOf(":");
    if (index > 0) {
      style[declaration.slice(0, index).trim()] = declaration.slice(index + 1).trim();
    }
  }
  return style;
}
function mergeStyles(user, part) {
  const combine = (style) => ({
    ...typeof style === "string" ? styleObject(style) : style,
    ...part
  });
  return typeof user === "function" ? (state) => combine(user(state)) : combine(user);
}
var trackers = /* @__PURE__ */ new WeakMap;
var deliveries = /* @__PURE__ */ new WeakMap;
function readPart(instance, part, defines, read) {
  const delivery = deliveries.get(instance);
  const slot = delivery?.slots?.[part.slot];
  if (!slot || slot[defines]) {
    delivery?.track(part);
  }
  return read();
}
function sameRecord(a, b) {
  if (a === b) {
    return true;
  }
  let count = 0;
  for (const key in a) {
    if (!(key in b) || !sameValue(a[key], b[key])) {
      return false;
    }
    count++;
  }
  for (const _ in b) {
    count--;
  }
  return count === 0;
}
function sameProps(a, b) {
  const one = a;
  const other = b;
  if (one === other) {
    return true;
  }
  for (const key in one) {
    if (!Object.is(one[key], other[key])) {
      return false;
    }
  }
  for (const key in other) {
    if (!(key in one)) {
      return false;
    }
  }
  return true;
}
function claim(entry, props) {
  if (props === entry.props) {
    entry.primaryUsers++;
  } else {
    (entry.others ??= []).push(props);
  }
  return () => {
    if (props === entry.props) {
      if (--entry.primaryUsers > 0) {
        return false;
      }
      const next = entry.others?.shift();
      if (!next) {
        return true;
      }
      entry.props = next;
      entry.primaryUsers = 1;
      for (let index2 = entry.others.length - 1;index2 >= 0; index2--) {
        if (entry.others[index2] === next) {
          entry.others.splice(index2, 1);
          entry.primaryUsers++;
        }
      }
      return false;
    }
    const index = entry.others?.indexOf(props) ?? -1;
    if (index >= 0) {
      entry.others.splice(index, 1);
    }
    return entry.primaryUsers === 0 && !entry.others?.length;
  };
}
function createTracker(instance, owner) {
  const entries = /* @__PURE__ */ new Map;
  return (name, props) => {
    const part = untrack(() => instance.part(name, props()));
    let entry = entries.get(part);
    if (!entry) {
      entries.set(part, entry = createTracked(instance, owner, part, name, props));
    }
    const current = entry;
    const release2 = claim(current, props);
    if (getOwner()) {
      onCleanup(() => {
        if (!release2() || entries.get(part) !== current) {
          return;
        }
        current.dispose();
        entries.delete(part);
      });
    }
    return entry;
  };
}
function lazyCounter(name) {
  let read;
  let write;
  return [() => {
    if (!read) {
      const [get, set] = runWithOwner(null, () => createSignal2(0, {
        ownedWrite: true,
        name
      }));
      read = get;
      write = set;
    }
    return read();
  }, () => {
    write?.((count) => count + 1);
  }];
}
function createTracked(instance, owner, part, name, props) {
  const [tick, bumpTick] = lazyCounter(`${name} tick`);
  const [attrsTick, bumpAttrsTick] = lazyCounter(`${name} attrs tick`);
  const [presence, bumpPresence] = lazyCounter(`${name} present`);
  let answers;
  const notify = (liveOnly, delivered) => {
    if (delivered) {
      return;
    }
    if (answers && answers.size > 0) {
      for (const [props2, shown] of answers.values()) {
        if (present(subscribed, props2) !== shown) {
          answers.clear();
          bumpPresence();
          break;
        }
      }
    }
    bumpTick();
    if (!liveOnly) {
      bumpAttrsTick();
    }
  };
  let rebinds;
  let subscribed = part;
  let unsubscribe = isServer ? () => {} : subscribe(part, notify);
  let selected;
  let seen = part.props;
  let next;
  let disposed = false;
  const follow = (part2, from) => {
    if (isServer || from !== entry.props) {
      return;
    }
    const target = next?.part ?? subscribed;
    if (part2 === target && sameProps(part2.props, seen)) {
      return;
    }
    selected ??= selectedKeys(subscribed, seen);
    const values = selectedKeys(part2);
    if (part2 === target && values === (next?.selected ?? selected)) {
      seen = part2.props;
      return;
    }
    seen = part2.props;
    const waiting = next !== undefined;
    next = {
      part: part2,
      selected: values,
      writes: writes(part2.store)
    };
    if (waiting) {
      return;
    }
    whenSettled(() => {
      const taken = next;
      next = undefined;
      if (disposed || !taken || taken.part === subscribed && taken.selected === selected) {
        return;
      }
      if (taken.part !== subscribed && rebinds) {
        for (const rebind of rebinds) {
          rebind(taken.part);
        }
      }
      subscribed = taken.part;
      selected = taken.selected;
      unsubscribe();
      unsubscribe = subscribe(taken.part, notify);
      if (writes(taken.part.store) !== taken.writes) {
        notify(false, false);
      }
    });
  };
  let scope = null;
  let disposeScope;
  const scopeOwner = () => {
    if (!disposeScope) {
      disposeScope = runWithOwner(owner(), () => createRoot2((dispose) => {
        scope = getOwner();
        return dispose;
      }));
    }
    return scope;
  };
  let stateReader;
  const entry = {
    part,
    props,
    primaryUsers: 0,
    owner: scopeOwner,
    tick,
    attrsTick,
    present(part2, from) {
      presence();
      const props2 = from === noProps ? part2.props : { ...part2.props };
      const shown = present(part2, props2);
      (answers ??= /* @__PURE__ */ new Map).set(from, [props2, shown]);
      return shown;
    },
    state(key) {
      stateReader ??= stateMemos(instance, name, () => entry.props, tick, scopeOwner, follow);
      return stateReader(key);
    },
    follow,
    onRebind(rebind) {
      (rebinds ??= /* @__PURE__ */ new Set).add(rebind);
      return () => rebinds?.delete(rebind);
    },
    dispose() {
      disposed = true;
      unsubscribe();
      disposeScope?.();
    }
  };
  return entry;
}
function stateMemos(instance, name, propsOf, tick, owner, follow) {
  let all;
  let keys;
  return (key) => {
    keys ??= /* @__PURE__ */ new Map;
    let memo = keys.get(key);
    if (!memo) {
      memo = runWithOwner(owner(), () => {
        const read = all ??= createMemo2(() => {
          tick();
          const props = propsOf();
          const part = instance.part(name, props());
          follow?.(part, props);
          return readPart(instance, part, "state", () => partState(part, part.props));
        }, {
          equals: sameSlotState,
          name: `${name} state`
        });
        return createMemo2(() => read()[key], {
          equals: sameSlotState,
          name: `${name} state.${key}`
        });
      });
      keys.set(key, memo);
    }
    return memo();
  };
}
function slotProps(user, own, attrs, state, render = false) {
  const element = state !== undefined;
  const has = (key) => !(element && key === "render") && ((key in own) || (key in untrack(attrs)) || (key in user));
  const read = (key) => {
    if (key in own) {
      return own[key];
    }
    if (key === "id" && user.id != null) {
      return user.id;
    }
    if (key === "style" && key in untrack(attrs) && user.style != null) {
      return mergeStyles(user.style, attrs().style);
    }
    if (key in untrack(attrs)) {
      const value = attrs()[key];
      return render && value === "" && booleans.has(key) ? true : value;
    }
    return key in user || key === "children" || key === "render" ? user[key] : attrs()[key];
  };
  const get = element ? (key) => key === "class" || key === "style" ? resolve3(read(key), state) : key === "children" ? resolveChildren(read(key), state) : key === "render" ? undefined : read(key) : read;
  const proxy = new Proxy({}, {
    get: (_, key) => typeof key === "string" ? get(key) : key === $PROXY ? proxy : undefined,
    has: (_, key) => typeof key === "string" ? has(key) : key === $PROXY,
    ownKeys() {
      const keys = new Set(Object.keys(attrs()));
      for (const key in own) {
        keys.add(key);
      }
      for (const key of Reflect.ownKeys(user)) {
        if (typeof key === "string" && !(element && key === "render")) {
          keys.add(key);
        }
      }
      return [...keys];
    },
    getOwnPropertyDescriptor(_, key) {
      if (typeof key !== "string" || !has(key)) {
        return;
      }
      return {
        enumerable: true,
        configurable: true,
        get: () => get(key)
      };
    }
  });
  return proxy;
}
var resolve3 = (value, state) => typeof value === "function" ? value(state) : value;
var resolveChildren = (value, state) => typeof value === "function" && value.length > 0 ? value(state) : value;
var settling;
function whenSettled(bind) {
  if (settling) {
    settling.push(bind);
    return;
  }
  const binds = settling = [bind];
  runWithOwner(null, () => onSettled(() => {
    settling = undefined;
    let failed;
    for (const bind2 of binds) {
      try {
        bind2();
      } catch (error) {
        failed ??= { error };
      }
    }
    if (failed) {
      throw failed.error;
    }
  }));
}
function slotParts(instance, tracked, name, props, user, memoize = true) {
  const partOf = () => instance.part(name, props());
  const first = tracked.part;
  const own = {};
  for (const type in handlers(first)) {
    const prop = propOf(type);
    own[prop] = (event) => untrack(() => {
      callHandler(user[prop], event);
      if (!event.defaultPrevented) {
        handlers(partOf())[type]?.(event);
      }
    });
  }
  let element = null;
  let attached = null;
  let bound = ref2(first, {
    by: "framework",
    attaches: "all"
  });
  const attach = (el) => {
    attached = el;
    hand(bound, el);
  };
  const settled = (el) => el.isConnected && !isHydrating();
  const bind = (el) => {
    element = el;
    if (settled(el)) {
      return attach(el);
    }
    whenSettled(() => {
      if (element !== el || attached === el) {
        return;
      }
      if (settled(el)) {
        return attach(el);
      }
      queueMicrotask(() => {
        if (element === el && attached !== el) {
          attach(el);
        }
      });
    });
  };
  const rebind = (part) => {
    if (untrack(partOf).key !== part.key) {
      return;
    }
    const next = ref2(part, {
      by: "framework",
      attaches: "all"
    });
    if (next === bound) {
      return;
    }
    release4(bound, attached);
    bound = next;
    if (attached) {
      hand(bound, attached);
    }
  };
  const offRebind = tracked.onRebind(rebind);
  onCleanup(() => {
    offRebind();
    if (attached) {
      release4(bound, attached);
    }
    element = attached = null;
  });
  const userRef = untrack(() => user.ref);
  own.ref = userRef ? [userRef, bind] : bind;
  const computeAttrs = () => {
    tracked.attrsTick();
    const part = partOf();
    tracked.follow(part, props);
    takeOwnId(part, user.id);
    const own2 = readPart(instance, part, "attrs", () => attrs(part, part.props));
    return toSolidProps(yieldToAuthor(own2, (name2) => user[name2] != null));
  };
  const attrs2 = memoize ? createMemo2(computeAttrs, {
    lazy: isServer,
    equals: sameRecord,
    name: `${name} attrs`
  }) : computeAttrs;
  return [own, attrs2];
}
var noProps = () => ({});
var holders = /* @__PURE__ */ new WeakMap;
var hand = (bound, el) => {
  holders.set(bound, el);
  bound(el);
};
var release4 = (bound, el) => {
  if (holders.get(bound) === el) {
    holders.delete(bound);
    bound(null);
  }
};
function usePrimitive(primitive, options) {
  const id = `ui-sdk-${createUniqueId()}`;
  const snapshot = createListSnapshots(primitive, (compute) => runWithOwner(null, () => createMemo2(compute)));
  let initial = untrack(() => snapshot({
    ...options(),
    id
  }));
  const instance = untrack(() => primitive(initial));
  onCleanup(() => instance.destroy());
  const current = createMemo2(() => snapshot({
    ...options(),
    id
  }), {
    equals: sameRecord,
    name: "options"
  });
  const delivered = instance.follow(() => untrack(current));
  const rootOwner = getOwner();
  let lazyOwner = isServer || isHydrating() ? createRoot2(() => getOwner()) : undefined;
  const getLazyOwner = () => {
    if (lazyOwner === undefined) {
      lazyOwner = runWithOwner(rootOwner, () => createRoot2(() => getOwner()));
    }
    return lazyOwner;
  };
  const syncedKeys = createMemo2(() => {
    current();
    const synced = delivered();
    if (!synced) {
      return "";
    }
    let keys = "";
    for (const key in synced) {
      keys += `${key}\x00`;
    }
    return keys;
  }, { name: "synced keys" });
  let marks;
  const getMarks = () => {
    if (marks) {
      return marks;
    }
    const created = untrack(() => runWithOwner(getLazyOwner(), () => {
      let before;
      return createProjection2((draft) => {
        const next = current();
        if (before) {
          touched(delivered(undefined, before), delivered(), (name) => {
            draft[name] = (draft[name] ?? 0) + 1;
          });
        }
        before = next;
      }, {});
    }));
    marks = created;
    return created;
  };
  deliveries.set(instance, {
    track(part) {
      if (!untrack(syncedKeys)) {
        syncedKeys();
        return;
      }
      const names = followed(part, untrack(delivered), part.props);
      if (names.length === 1) {
        syncedKeys();
        return;
      }
      const active = getMarks();
      for (const name of names) {
        active[name];
      }
    },
    slots: primitive.slots
  });
  createEffect2(current, (next) => {
    const made = initial;
    initial = undefined;
    if (!made || !sameRecord(made, next)) {
      untrack(() => instance.setOptions(next));
    }
  }, { name: "options" });
  const track = createTracker(instance, getLazyOwner);
  trackers.set(instance, track);
  const handle = {
    primitive,
    instance,
    get api() {
      return instance.api;
    },
    get state() {
      return instance.get();
    },
    present(name, props = noProps) {
      const tracked = track(name, props);
      const part = instance.part(name, props());
      tracked.follow(part, props);
      return readPart(instance, part, "present", () => tracked.present(part, props));
    },
    slot(name, props = noProps, user = {}) {
      const [own, attrs] = slotParts(instance, track(name, props), name, props, user);
      return slotProps(user, own, attrs);
    }
  };
  return handle;
}
function rootScope(root) {
  const render = root;
  const label = `<${root.name || "Root"}>`;
  const scoped = (props) => createMemo2(() => untrack(() => render(props), label), { name: root.name });
  Object.defineProperty(scoped, "name", { value: root.name });
  return scoped;
}
function slotState(instance, tracked, name, props) {
  let read = tracked.state;
  if (props !== tracked.props) {
    let owner = null;
    const dispose = runWithOwner(tracked.owner(), () => createRoot2((dispose2) => {
      owner = getOwner();
      return dispose2;
    }));
    if (getOwner()) {
      onCleanup(dispose);
    }
    read = stateMemos(instance, name, () => props, tracked.tick, () => owner);
  }
  return new Proxy({}, { get: (_, key) => typeof key === "string" ? read(key) : undefined });
}
var elements2 = /* @__PURE__ */ new Map;
function elementOf(tag) {
  let element = elements2.get(tag);
  if (!element) {
    element = dynamic(() => tag, { static: true });
    elements2.set(tag, element);
  }
  return element;
}
var namespaces = {
  svg: "http://www.w3.org/2000/svg",
  mathml: "http://www.w3.org/1998/Math/MathML"
};
var skipRender = (key) => key === "render";
function createElement2(tag, user, own, attrs, state) {
  const el = SVGElements.has(tag) ? document.createElementNS(namespaces.svg, tag) : MathMLElements.has(tag) ? document.createElementNS(namespaces.mathml, tag) : document.createElement(tag);
  const staticClass = untrack(() => isStatic(user, "class") && typeof user.class !== "function");
  const staticStyle = untrack(() => isStatic(user, "style") && typeof user.style !== "function");
  const noId = untrack(() => isStatic(user, "id") && user.id == null);
  const noStyle = staticStyle && untrack(() => user.style == null);
  const part = noId && noStyle ? attrs : () => {
    const current = attrs();
    const id = user.id;
    const style = "style" in current ? resolve3(user.style, state) : undefined;
    if (id == null && style == null) {
      return current;
    }
    const merged = { ...current };
    if (id != null) {
      merged.id = id;
    }
    if (style != null) {
      merged.style = mergeStyles(style, current.style);
    }
    return merged;
  };
  if (staticClass && staticStyle) {
    spread(el, [
      user,
      part,
      own
    ], true, skipRender);
  } else {
    const resolved = () => {
      const { class: classes, style } = user;
      const hasClass = typeof classes === "function";
      const hasStyle = typeof style === "function" && !("style" in attrs());
      if (!hasClass && !hasStyle) {
        return;
      }
      return hasClass && hasStyle ? {
        class: classes(state),
        style: style(state)
      } : hasClass ? { class: classes(state) } : { style: style(state) };
    };
    spread(el, [
      user,
      resolved,
      part,
      own
    ], true, skipRender);
  }
  const content = untrack(() => isStatic(user, "children") ? user.children : () => user.children);
  if (typeof content === "function") {
    insert(el, () => resolveChildren(user.children, state));
  } else if (content != null) {
    insert(el, content);
  }
  return el;
}
function renderElement(tag, user, own, attrs, state) {
  const make = (render2) => {
    if (typeof render2 === "function") {
      const props = slotProps(user, own, attrs, state, true);
      return createMemo2(() => render2(props, state), { lazy: isServer });
    }
    if (isServer || isHydrating() || untrack(() => user.is ?? user.xmlns) != null) {
      const Tag = elementOf(tag);
      return createComponent(Tag, merge3(() => {
        return slotProps(user, own, attrs, state);
      }));
    }
    return createElement2(tag, user, own, attrs, state);
  };
  if (isServer || untrack(() => isStatic(user, "render"))) {
    return make(untrack(() => user.render));
  }
  const render = createMemo2(() => user.render, { transparent: true });
  return createMemo2(() => {
    const current = render();
    return untrack(() => make(current));
  }, { transparent: true });
}
function renderStatic(tag, view, user) {
  const current = createMemo2(view);
  const attrs = createMemo2(() => toSolidProps(current().attrs));
  const state = new Proxy({}, { get: (_, key) => current().state[key] });
  return renderElement(tag, user, {}, attrs, state);
}
function provided(element) {
  if (isServer && typeof element === "function") {
    element();
  }
  return element;
}
var scopes2 = /* @__PURE__ */ new WeakMap;
function scopeOf2(primitive) {
  let context = scopes2.get(primitive);
  if (!context) {
    scopes2.set(primitive, context = createContext2(null));
  }
  return context;
}
var kindOf = (spec) => typeof spec === "string" ? spec : typeof spec === "object" ? spec.kind : "value";
var fromOf = (spec, key) => {
  if (typeof spec !== "object") {
    return;
  }
  const [slot, prop = key] = spec.from.split(".");
  return {
    slot,
    prop
  };
};
var providers = /* @__PURE__ */ new WeakMap;
function providersOf(primitive) {
  let slots = providers.get(primitive);
  if (!slots) {
    const schema = schemaOf(primitive);
    slots = new Set(Object.values(schema.slots).flatMap((props) => Object.entries(props).flatMap(([key, spec]) => fromOf(spec, key)?.slot ?? [])));
    providers.set(primitive, slots);
  }
  return slots;
}
var keyedSlots = /* @__PURE__ */ new WeakMap;
function keyedOf(primitive) {
  let slots = keyedSlots.get(primitive);
  if (!slots) {
    const schema = schemaOf(primitive);
    slots = new Set(Object.entries(schema.slots).flatMap(([slot, props]) => Object.values(props).some((spec) => kindOf(spec) === "key") ? [slot] : []));
    keyedSlots.set(primitive, slots);
  }
  return slots;
}
var pascal = (name) => name.replace(/(^|-)(\w)/g, (_, _dash, char) => char.toUpperCase());
function pick(props, schema) {
  const named = {};
  for (const key in schema) {
    const value = props[key];
    if (value !== undefined) {
      named[key] = value;
    }
  }
  return named;
}
function needsState(user) {
  return untrack(() => !isStatic(user, "render") || typeof user.render === "function" || !isStatic(user, "class") || typeof user.class === "function" || !isStatic(user, "style") || typeof user.style === "function" || !isStatic(user, "children") || typeof user.children === "function");
}
function renderSlot(owner, slot, part, props, tag) {
  const { instance } = owner;
  const tracked = trackers.get(instance)(slot, part);
  const element = () => {
    const stateful = isServer || isHydrating() || needsState(props);
    const direct = !stateful && untrack(() => props.is == null && props.xmlns == null);
    const [own, attrs] = slotParts(instance, tracked, slot, part, props, !direct);
    const state = stateful ? slotState(instance, tracked, slot, part) : undefined;
    return renderElement(tag, props, own, attrs, state);
  };
  const definition = owner.primitive.slots?.[slot];
  if (definition && !definition.present) {
    return element();
  }
  const present = () => {
    const current = instance.part(slot, part());
    tracked.follow(current, part);
    return readPart(instance, current, "present", () => tracked.present(current, part));
  };
  return createComponent(Show, {
    get when() {
      return present();
    },
    get children() {
      return element();
    }
  });
}
function usePart(handle, slot, part = noProps, props = {}, tag = "div") {
  const primitive = typeof handle === "function" ? handle : handle.primitive;
  const Scope = scopeOf2(primitive);
  const scope = useContext(Scope);
  const owner = typeof handle === "function" ? scope?.handle : handle;
  if (!owner) {
    throw new Error(`The ${slot} part must be used inside its primitive's root.`);
  }
  const slotProps2 = part;
  const provides = providersOf(primitive).has(slot);
  if (owner === scope?.handle && !provides) {
    return renderSlot(owner, slot, slotProps2, props, tag);
  }
  const inherited = owner === scope?.handle ? scope.around : {};
  const aroundProps = keyedOf(primitive).has(slot) ? () => ({
    ...slotProps2(),
    value: slotProps2().id
  }) : slotProps2;
  const around = provides ? {
    ...inherited,
    [slot]: aroundProps
  } : inherited;
  return provided(createComponent(Scope, {
    value: {
      handle: owner,
      around
    },
    get children() {
      return renderSlot(owner, slot, slotProps2, props, tag);
    }
  }));
}
function useNearest(primitive) {
  return useContext(scopeOf2(primitive))?.handle;
}
function providePrimitive(handle, children2) {
  const Scope = scopeOf2(handle.primitive);
  const scope = {
    handle,
    around: {}
  };
  return provided(createComponent(Scope, {
    value: scope,
    get children() {
      return children2();
    }
  }));
}
function createParts(primitive, tags) {
  const schema = schemaOf(primitive);
  const Scope = scopeOf2(primitive);
  const name = pascal(primitive.name);
  const parts = {};
  const rootTag = tags.root;
  const rootProps = schema.slots.root ?? {};
  const hasRootProps = Object.keys(rootProps).length > 0;
  const rootOmit = /* @__PURE__ */ new Set([...Object.keys(schema.options), ...Object.keys(rootProps)]);
  parts.Root = rootScope((props) => {
    const handle = usePrimitive(primitive, () => pick(props, schema.options));
    if (rootTag) {
      const rest = omit(props, (key) => rootOmit.has(key));
      return usePart(handle, "root", hasRootProps ? () => pick(props, rootProps) : noProps, rest, rootTag);
    }
    return providePrimitive(handle, () => props.children);
  });
  for (const [slot, tag] of Object.entries(tags)) {
    if (slot === "root") {
      continue;
    }
    const propsSchema = schema.slots[slot] ?? {};
    const schemaKeys = Object.keys(propsSchema);
    const hasProps = schemaKeys.length > 0;
    const hasOmit = schemaKeys.some((key) => key !== "id");
    const ids = schemaKeys.filter((key) => kindOf(propsSchema[key]) === "id");
    const keyProp = schemaKeys.find((key) => kindOf(propsSchema[key]) === "key");
    const froms = [];
    for (const key of schemaKeys) {
      const from = fromOf(propsSchema[key], key);
      if (from) {
        froms.push([key, from]);
      }
    }
    const required = Object.entries(propsSchema).flatMap(([key, spec]) => typeof spec === "object" && spec.required ? fromOf(spec, key)?.slot ?? [] : []);
    parts[pascal(slot)] = (props) => {
      const scope = useContext(Scope);
      if (!scope) {
        throw new Error(`<${name}${pascal(slot)}> must be used inside <${name}>.`);
      }
      for (const parent of required) {
        if (!scope.around[parent]) {
          throw new Error(`<${name}${pascal(slot)}> must be used inside <${name}${pascal(parent)}>.`);
        }
      }
      if (!hasProps) {
        return usePart(scope.handle, slot, noProps, props, tag);
      }
      let made;
      if (ids.length > 0) {
        made = {};
        for (const key of ids) {
          made[key] = createUniqueId();
        }
      }
      const part = () => {
        const named = pick(props, propsSchema);
        if (made) {
          for (const key of ids) {
            if (named[key] === undefined) {
              named[key] = made[key];
            }
          }
        }
        for (const [key, from] of froms) {
          if (named[key] === undefined) {
            const value = scope.around[from.slot]?.()[from.prop];
            if (value !== undefined) {
              named[key] = value;
            }
          }
        }
        if (keyProp) {
          named.id = scope.handle.api.internal.keyOf(named[keyProp]);
        }
        return named;
      };
      const element = hasOmit ? omit(props, (key) => key !== "id" && (key in propsSchema)) : props;
      return usePart(scope.handle, slot, part, element, tag);
    };
  }
  return parts;
}
function createChildFlag() {
  let present = false;
  const [version, setVersion] = createSignal2(0, { ownedWrite: true });
  return [() => {
    if (!isServer) {
      version();
    }
    return present;
  }, (next) => {
    present = next;
    if (!isServer) {
      setVersion((count) => count + 1);
    }
  }];
}
function mayHaveProp(props, key, allowNull = false) {
  return untrack(() => !isStatic(props, key) || (allowNull ? props[key] !== undefined : props[key] != null));
}

// node_modules/@ui-sdk/solid/dist/controller-target.js
var controlled = /* @__PURE__ */ new WeakMap;
function controlledSignal(controller) {
  let current = controlled.get(controller);
  if (!current) {
    controlled.set(controller, current = createSignal2(undefined, { ownedWrite: true }));
  }
  return current;
}
function useControllerTarget(controller, nearest) {
  return () => {
    const current = controller();
    return (current && controlledSignal(current)[0]()) ?? nearest ?? undefined;
  };
}
function useControllerEntry(controller, value) {
  createEffect2(controller, (current) => {
    if (!current) {
      return;
    }
    const [get, set] = controlledSignal(current);
    let registered = false;
    queueMicrotask(() => {
      if (registered) {
        return;
      }
      registered = true;
      set(() => value);
    });
    return () => {
      registered = true;
      if (untrack(get) === value) {
        set(undefined);
      }
    };
  });
}

// node_modules/@ui-sdk/solid/dist/popup.js
var _tmpl$ = /* @__PURE__ */ template(`<div>`);
var noContainer = () => {
  return;
};
var InheritedContainer = createContext2(noContainer);
function usePopupContainer(own) {
  const inherited = useContext(InheritedContainer);
  if (own === noContainer) {
    return inherited;
  }
  return () => own() ?? inherited();
}
function resolvePopupContainer(props, fromRoot) {
  return usePopupContainer(mayHaveProp(props, "container", true) ? () => props.container ?? fromRoot() : fromRoot);
}
function providesContainer(props, context) {
  return mayHaveProp(props, "container", true) || useContext(context) !== noContainer;
}
function renderPopup(element, container, inline) {
  if (!isServer && !isHydrating() && container === noContainer && !inline && portalTarget(undefined) == null) {
    return element();
  }
  const target = createMemo2(() => inline?.() ? null : portalTarget(container()));
  const content = () => createComponent(InheritedContainer, {
    value: container,
    get children() {
      return element();
    }
  });
  return memo(() => {
    return memo(() => {
      return !!target();
    })() ? createComponent(Portal, {
      get mount() {
        return target();
      },
      get children() {
        return content();
      }
    }) : content();
  });
}
function sheetViewport(popup, element) {
  return memo(() => {
    return memo(() => {
      return !!popup.present("viewport");
    })() ? (() => {
      var _el$ = getNextElement(_tmpl$);
      spread(_el$, () => {
        return popup.slot("viewport");
      }, true);
      insert(_el$, scope(() => {
        return element();
      }));
      runHydrationEvents();
      return _el$;
    })() : element();
  });
}

// node_modules/@ui-sdk/solid/dist/menu.js
var parts = createParts(menu, {
  separator: "div",
  shortcut: "span"
});
var menuMeta = /* @__PURE__ */ new WeakMap;
var GroupContext = createContext2(null);
var RadioGroupContext = createContext2(null);
var ItemContext = createContext2(null);
function useMenu() {
  const context = useNearest(menu);
  if (!context) {
    throw new Error("Menu parts must be used inside <Menu>.");
  }
  return context;
}
var Menu = /* @__PURE__ */ rootScope(function Menu2(props) {
  const menubar = useContext(MenubarContext);
  const options = omit(props, "children", "container");
  const menu2 = usePrimitive(menu, menubar ? () => ({
    ...options,
    menubar: () => menubar.api
  }) : () => options);
  if (untrack(() => !isStatic(props, "controller") || props.controller != null)) {
    useControllerEntry(() => props.controller, menu2);
  }
  const hasData = mayHaveProp(props, "items");
  const ownContent = hasData ? createChildFlag() : undefined;
  const hasContainer = mayHaveProp(props, "container", true);
  menuMeta.set(menu2, {
    container: hasContainer ? () => props.container : noContainer,
    apple: appleSignal(menu2),
    setOwnContent: ownContent?.[1]
  });
  const children = () => menubar ? createComponent(MenubarContext, {
    value: null,
    get children() {
      return props.children;
    }
  }) : props.children;
  if (!ownContent) {
    return providePrimitive(menu2, children);
  }
  const [hasContent] = ownContent;
  return providePrimitive(menu2, () => [memo(children), memo(() => {
    return memo(() => {
      return !!(props.items && !hasContent());
    })() ? createComponent(MenuDataContent, { get items() {
      return props.items ?? [];
    } }) : undefined;
  })]);
});
function MenuDataContent(props) {
  return renderMenuContent({ get children() {
    return createComponent(MenuItems, { get items() {
      return props.items;
    } });
  } }, false);
}
var withState = (children, state) => typeof children === "function" ? children(state) : children;
function appleSignal(menu) {
  const owner = getOwner();
  let apple;
  return () => {
    if (!apple) {
      const [read, write] = createSignal2(menu.state.apple, { ownedWrite: true });
      apple = read;
      if (!isServer) {
        const unsubscribe = menu.instance.subscribe(() => write(menu.state.apple));
        runWithOwner(owner, () => onCleanup(unsubscribe));
      }
    }
    return apple();
  };
}
function MenuTrigger(props) {
  const nearest = useNearest(menu) ?? null;
  const rest = omit(props, "disabled", "focusableWhenDisabled", "payload", "shortcut", "controller");
  const trigger = () => ({
    disabled: props.disabled,
    focusableWhenDisabled: props.focusableWhenDisabled,
    payload: props.payload,
    shortcut: props.shortcut
  });
  if (nearest && untrack(() => isStatic(props, "controller") && props.controller == null)) {
    return triggerPart(nearest, "trigger", "button", trigger, rest);
  }
  return withTarget(useControllerTarget(() => props.controller, nearest), (menu) => triggerPart(menu, "trigger", "button", trigger, rest), () => renderStatic("button", () => ({
    attrs: {},
    state: {
      open: false,
      disabled: !!props.disabled
    }
  }), merge3(rest, {
    type: "button",
    get disabled() {
      return props.disabled && !props.focusableWhenDisabled;
    },
    get "aria-disabled"() {
      return props.disabled && props.focusableWhenDisabled || undefined;
    }
  })));
}
function withTarget(target, render, fallback) {
  const menu = createMemo2(target, { transparent: true });
  return createMemo2(() => {
    const current = menu();
    return untrack(() => current ? render(current) : fallback());
  }, { transparent: true });
}
function triggerPart(menu, slot, tag, trigger, props) {
  const id = createUniqueId();
  return usePart(menu, slot, () => ({
    id,
    ...trigger()
  }), props, tag);
}
function renderMenuContent(props, registerOwn) {
  const menu = useMenu();
  const content = () => ({
    side: props.side,
    align: props.align,
    sideOffset: props.sideOffset,
    alignOffset: props.alignOffset,
    collisionPadding: props.collisionPadding,
    arrowPadding: props.arrowPadding,
    anchor: props.anchor,
    finalFocus: props.finalFocus,
    keepMounted: props.keepMounted
  });
  const nested = menu.state.nested;
  const meta = menuMeta.get(menu);
  if (registerOwn && !nested && meta?.setOwnContent) {
    meta.setOwnContent(true);
    onCleanup(() => meta.setOwnContent(false));
  }
  return createComponent(Show, {
    get when() {
      return menu.present("content", content);
    },
    get children() {
      return (() => {
        const rest = omit(props, "side", "align", "sideOffset", "alignOffset", "collisionPadding", "arrowPadding", "anchor", "finalFocus", "keepMounted", "container");
        const element = () => usePart(menu, "content", content, rest, "div");
        if (nested) {
          return element();
        }
        const target = resolvePopupContainer(props, meta?.container ?? noContainer);
        return renderPopup(() => sheetViewport(menu, element), target);
      })();
    }
  });
}
function MenuContent(props) {
  return renderMenuContent(props, true);
}
function MenuItem(props) {
  const menu = useMenu();
  const id = createUniqueId();
  const item = () => ({
    id,
    value: props.value,
    label: props.label,
    disabled: props.disabled,
    shortcut: props.shortcut,
    closeOnSelect: props.closeOnSelect,
    destructive: props.destructive,
    onSelect: props.onSelect
  });
  const rest = omit(props, "value", "label", "disabled", "shortcut", "closeOnSelect", "destructive", "onSelect");
  if (untrack(() => isStatic(props, "shortcut") && !props.shortcut)) {
    return usePart(menu, "item", item, rest, "div");
  }
  const apple = menuMeta.get(menu)?.apple ?? (() => false);
  const withShortcut = merge3(rest, { get children() {
    return (state) => [memo(() => {
      return withState(rest.children, state);
    }), createComponent(Show, {
      get when() {
        return props.shortcut;
      },
      children: (shortcut) => createComponent(MenuShortcut, { get children() {
        return formatShortcut(shortcut(), apple());
      } })
    })];
  } });
  return usePart(menu, "item", item, withShortcut, "div");
}
var MenuShortcut = parts.Shortcut;
function MenuCheckboxItem(props) {
  const menu = useMenu();
  menu.instance.use(menuCheckable);
  const item = () => ({
    value: props.value,
    label: props.label,
    disabled: props.disabled,
    checked: props.checked,
    defaultChecked: props.defaultChecked,
    onCheckedChange: props.onCheckedChange,
    closeOnSelect: props.closeOnSelect
  });
  const rest = omit(props, "value", "label", "disabled", "checked", "defaultChecked", "onCheckedChange", "closeOnSelect");
  const indicator = {
    item: "checkbox-item",
    itemKey: () => props.value,
    checked: () => props.checked
  };
  return createComponent(ItemContext, {
    value: indicator,
    get children() {
      return usePart(menu, "checkbox-item", item, rest, "div");
    }
  });
}
function MenuRadioGroup(props) {
  const menu = useMenu();
  menu.instance.use(menuCheckable);
  const generated = createUniqueId();
  const group = () => props.name ?? generated;
  const part = () => ({
    id: group(),
    name: group(),
    unnamed: props.name === undefined,
    value: props.value,
    defaultValue: props.defaultValue,
    onValueChange: props.onValueChange
  });
  const rest = omit(props, "name", "value", "defaultValue", "onValueChange");
  const recorded = createMemo2(() => {
    const current = part();
    attrs(menu.instance.part("radio-group", current));
    return current.value;
  });
  const withContext = merge3(rest, {
    get children() {
      return (state) => createComponent(RadioGroupContext, {
        value: {
          name: group,
          value: () => (recorded(), state.value)
        },
        get children() {
          return withState(rest.children, state);
        }
      });
    }
  });
  return usePart(menu, "radio-group", part, withContext, "div");
}
function MenuRadioItem(props) {
  const menu = useMenu();
  menu.instance.use(menuCheckable);
  const radioGroup = useContext(RadioGroupContext);
  if (!radioGroup) {
    throw new Error("<MenuRadioItem> must be used inside <MenuRadioGroup>.");
  }
  const group = () => (radioGroup.value(), radioGroup.name());
  const item = () => ({
    group: group(),
    value: props.value,
    label: props.label,
    disabled: props.disabled,
    closeOnSelect: props.closeOnSelect
  });
  const rest = omit(props, "value", "label", "disabled", "closeOnSelect");
  const indicator = {
    item: "radio-item",
    itemKey: () => props.value,
    group
  };
  return createComponent(ItemContext, {
    value: indicator,
    get children() {
      return usePart(menu, "radio-item", item, rest, "div");
    }
  });
}
function MenuGroup(props) {
  const menu = useMenu();
  const id = createUniqueId();
  return createComponent(GroupContext, {
    value: id,
    get children() {
      return usePart(menu, "group", () => ({ id }), props, "div");
    }
  });
}
function MenuGroupLabel(props) {
  const menu = useMenu();
  const radioGroup = useContext(RadioGroupContext);
  const plainGroup = useContext(GroupContext);
  if (!radioGroup && !plainGroup) {
    throw new Error("<MenuGroupLabel> must be used inside <MenuGroup> or <MenuRadioGroup>.");
  }
  const group = () => radioGroup?.name() ?? plainGroup ?? "";
  return usePart(menu, "group-label", () => ({
    id: group(),
    group: group()
  }), props, "div");
}
var MenuSeparator = parts.Separator;
var MenuSub = /* @__PURE__ */ rootScope(function MenuSub2(props) {
  const parent = useMenu();
  const options = omit(props, "children");
  const menu2 = usePrimitive(menu, () => ({
    ...options,
    parent: parent.api
  }));
  menuMeta.set(menu2, { apple: menuMeta.get(parent)?.apple ?? (() => false) });
  return providePrimitive(menu2, () => props.children);
});
function MenuSubTrigger(props) {
  const menu = useMenu();
  return usePart(menu, "trigger", () => ({ disabled: props.disabled }), omit(props, "disabled"), "div");
}
var MenuSubContent = MenuContent;
function MenuItems(props) {
  const entries = createMemo2(() => props.items.map((entry, index) => {
    const item = typeof entry === "string" ? {
      value: entry,
      label: entry
    } : entry;
    return {
      key: entryKey(item, index),
      item
    };
  }));
  return createComponent(For, {
    get each() {
      return entries();
    },
    keyed: (entry) => entry.key,
    children: (entry) => createComponent(MenuEntry, { get item() {
      return entry().item;
    } })
  });
}
function entryKey(item, index) {
  switch (item.type) {
    case undefined:
    case "item":
    case "checkbox":
      return `${item.type ?? "item"}:${item.value}`;
    case "radio-group":
      return `radio-group:${item.name}`;
    default:
      return `${item.type}:${index}`;
  }
}
function MenuEntry(props) {
  const entry = () => props.item;
  switch (untrack(() => props.item.type)) {
    case undefined:
    case "item": {
      const item = entry;
      return createComponent(MenuItem, {
        get value() {
          return item().value;
        },
        get disabled() {
          return item().disabled;
        },
        get shortcut() {
          return item().shortcut;
        },
        get closeOnSelect() {
          return item().closeOnSelect;
        },
        get destructive() {
          return item().destructive;
        },
        get children() {
          return item().label;
        }
      });
    }
    case "separator":
      return createComponent(MenuSeparator, {});
    case "group": {
      const group = entry;
      return createComponent(MenuGroup, { get children() {
        return [createComponent(Show, {
          get when() {
            return group().label;
          },
          get children() {
            return createComponent(MenuGroupLabel, { get children() {
              return group().label;
            } });
          }
        }), createComponent(MenuItems, { get items() {
          return group().items;
        } })];
      } });
    }
    case "checkbox": {
      const item = entry;
      return createComponent(MenuCheckboxItem, {
        get value() {
          return item().value;
        },
        get disabled() {
          return item().disabled;
        },
        get checked() {
          return item().checked;
        },
        get defaultChecked() {
          return item().defaultChecked;
        },
        get closeOnSelect() {
          return item().closeOnSelect;
        },
        get children() {
          return item().label;
        }
      });
    }
    case "radio-group": {
      const group = entry;
      return createComponent(MenuRadioGroup, {
        get name() {
          return group().name;
        },
        get value() {
          return group().value;
        },
        get defaultValue() {
          return group().defaultValue;
        },
        get children() {
          return [createComponent(Show, {
            get when() {
              return group().label;
            },
            get children() {
              return createComponent(MenuGroupLabel, { get children() {
                return group().label;
              } });
            }
          }), createComponent(For, {
            get each() {
              return group().items;
            },
            keyed: (radio) => radio.value,
            children: (radio) => createComponent(MenuRadioItem, {
              get value() {
                return radio().value;
              },
              get disabled() {
                return radio().disabled;
              },
              get children() {
                return radio().label;
              }
            })
          })];
        }
      });
    }
    case "submenu": {
      const submenu = entry;
      return createComponent(MenuSub, { get children() {
        return [createComponent(MenuSubTrigger, {
          get disabled() {
            return submenu().disabled;
          },
          get children() {
            return submenu().label;
          }
        }), createComponent(MenuSubContent, { get children() {
          return createComponent(MenuItems, { get items() {
            return submenu().items;
          } });
        } })];
      } });
    }
  }
}

// node_modules/@ui-sdk/core/dist/foundation/gauge/gauge.js
function gaugeSettings(options) {
  const min = finite(options.min, 0);
  return {
    min,
    max: Math.max(min, finite(options.max, 100)),
    format: options.format,
    locale: options.locale,
    getValueLabel: options.getValueLabel
  };
}
function finite(value, fallback) {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}
function percentBetween(value, min, max) {
  if (max <= min) {
    return value >= max ? 100 : 0;
  }
  return (clamp(value, min, max) - min) / (max - min) * 100;
}
function formatGaugeValue(value, settings) {
  if (value === null) {
    return "";
  }
  const { format, min, max } = settings;
  const locale = localeOf(settings);
  if (typeof format === "function") {
    return format(value);
  }
  if (format && format.style !== "percent") {
    return formatNumber(value, locale, format);
  }
  return formatNumber(percentBetween(value, min, max) / 100, locale, format ?? { style: "percent" });
}
function gaugeValueText(value, settings) {
  const formatted = formatGaugeValue(value, settings);
  if (!settings.getValueLabel) {
    return formatted || undefined;
  }
  const percent = value === null ? null : percentBetween(value, settings.min, settings.max);
  return settings.getValueLabel(value, {
    formatted,
    percent,
    min: settings.min,
    max: settings.max
  });
}
function gaugeAria(value, settings) {
  return {
    "aria-valuemin": String(settings.min),
    "aria-valuemax": String(settings.max),
    "aria-valuenow": value === null ? undefined : String(clamp(value, settings.min, settings.max)),
    "aria-valuetext": gaugeValueText(value, settings)
  };
}
function indicatorStyle(percent) {
  return percent === null ? undefined : css({ "inset-inline-start": 0, width: `${roundPercent(percent)}%` });
}
function roundPercent(percent) {
  return Math.round(percent * 1e4) / 1e4;
}
var labelId = (id) => `${id}-label`;
var labelledBy = (state, id) => state.labels || !state.bound ? labelId(id) : undefined;
function gaugeApi(store) {
  return {
    internal: {
      label: () => {
        store.set({ labels: store.get().labels + 1 });
        let bound = true;
        return () => {
          if (!bound) {
            return;
          }
          bound = false;
          store.set({ labels: store.get().labels - 1 });
        };
      }
    }
  };
}

// node_modules/@ui-sdk/core/dist/components/meter/meter.js
init_dev_stub();
var percentOf = (state) => percentBetween(state.value, state.min, state.max);
function meterState(state) {
  return { value: state.value, percent: percentOf(state) };
}
function settings(options) {
  const shared = gaugeSettings(options);
  return { ...shared, value: finite(options.value, shared.min) };
}
var meterPrimitive = /* @__PURE__ */ definePrimitive({
  name: "meter",
  options: {
    min: "number",
    max: "number",
    format: "value",
    locale: "string",
    getValueLabel: "value",
    value: "number"
  },
  state: (options) => ({
    ...settings(options),
    labels: 0,
    bound: false,
    pageLocale: null
  }),
  sync: settings,
  controlled: [],
  api: ({ store }) => gaugeApi(store),
  slots: (slot) => ({
    root: slot({
      role: "meter",
      state: meterState,
      attrs: (state, { id }) => ({
        ...gaugeAria(state.value, state),
        "aria-labelledby": labelledBy(state, id),
        style: css({ "--meter-value": `${roundPercent(percentOf(state))}%` })
      }),
      bind: (el, { store, id }) => {
        bindPageLocale(el, (pageLocale) => store.set({ pageLocale }));
        if (dev) {
          checkName(el, "Meter", { component: "meter", id });
        }
        return flagWhileBound(store, "bound");
      }
    }),
    track: slot({ state: meterState }),
    indicator: slot({
      state: meterState,
      attrs: (state) => ({ style: indicatorStyle(percentOf(state)) })
    }),
    label: slot({
      state: meterState,
      attrs: (_, { id }) => ({ id: labelId(id) }),
      bind: (_, { api }) => api.internal.label()
    }),
    value: slot({
      state: (state) => ({
        ...meterState(state),
        text: formatGaugeValue(state.value, state)
      }),
      attrs: () => ({ "aria-hidden": "true" })
    })
  })
});
var meter = meterPrimitive;

// node_modules/@ui-sdk/solid/dist/meter.js
var parts2 = createParts(meter, {
  root: "div",
  track: "div",
  indicator: "div",
  label: "span",
  value: "span"
});
var Meter = parts2.Root;
var MeterTrack = parts2.Track;
var MeterIndicator = parts2.Indicator;
var MeterLabel = parts2.Label;
function MeterValue(props) {
  return createComponent(parts2.Value, merge3(props, { get children() {
    return props.children ?? ((state) => state.text);
  } }));
}

// node_modules/@ui-sdk/solid/dist/preferences.js
var _tmpl$2 = /* @__PURE__ */ template(`<div><!$><!/><!$><!/>`);
var _tmpl$22 = /* @__PURE__ */ template(`<script>`);
function Preferences(props) {
  const rest = omit(props, "preferences", "nonce", "children");
  let element;
  const [mounted, setMounted] = createSignal2(false, { ownedWrite: true });
  const server = () => {
    const shown = {};
    if (isServer) {
      for (const preference of props.preferences) {
        if (!preference.global) {
          shown[preference.attribute] = preference.initialState.value;
        }
      }
    }
    return shown;
  };
  createEffect2(() => props.preferences, (list) => {
    const write = () => {
      for (const preference of list) {
        (preference.global ? document.documentElement : element)?.setAttribute(preference.attribute, preference.get().value);
      }
    };
    const stops = list.map((preference) => preference.subscribe(write));
    write();
    setMounted(true);
    return () => stops.forEach((stop) => stop());
  });
  var _el$ = getNextElement(_tmpl$2);
  var _el$2 = _el$.firstChild;
  var [_el$3, _el$4] = getNextMarker(_el$2.nextSibling);
  var _el$5 = _el$3.nextSibling;
  var [_el$6, _el$7] = getNextMarker(_el$5.nextSibling);
  spread(_el$, [
    rest,
    server,
    {
      "data-slot": "preferences",
      style: { display: "contents" }
    }
  ], true);
  ref(() => {
    return (el) => element = el;
  }, _el$);
  insert(_el$, scope((() => {
    var _c$ = memo(() => {
      return !!mounted();
    });
    return () => {
      return _c$() ? null : (() => {
        var _el$8 = getNextElement(_tmpl$22);
        effect2(() => {
          return {
            e: props.nonce,
            t: preferencesScript(props.preferences)
          };
        }, ({ e, t }, _p$) => {
          e !== _p$?.e && setAttribute(_el$8, "nonce", e);
          t !== _p$?.t && setProperty(_el$8, "innerHTML", t);
        });
        return _el$8;
      })();
    };
  })()), _el$3, _el$4);
  insert(_el$, scope(() => {
    return props.children;
  }), _el$6, _el$7);
  runHydrationEvents();
  return _el$;
}
function usePreference(preference) {
  const [state, setState] = createSignal2(preference.initialState, { ownedWrite: true });
  createEffect2(() => preference, (current) => {
    const stop = current.subscribe(() => setState(() => current.get()));
    setState(() => current.get());
    return stop;
  });
  return state;
}

// node_modules/@ui-sdk/core/dist/components/tooltip/tooltip.js
init_dev_stub();
init_announce();

// node_modules/@ui-sdk/core/dist/foundation/popups/popup-hover-presets.js
var tooltipPreset = {
  payload: createPopupPayload,
  behavior: "tooltip",
  role: "tooltip",
  side: "top",
  delay: 600,
  closeDelay: 0,
  focusDelay: 0,
  placement,
  hover: hoverOpening,
  focus: focusOpening,
  group: warmGroup,
  resetStyles: styleReset
};

// node_modules/@ui-sdk/core/dist/components/tooltip/tooltip.js
var labels = (state) => (state.type ?? (state.unnamed ? "label" : "description")) === "label";
function hasOwnName(el, contentId) {
  const labelledby = el.getAttribute("aria-labelledby");
  return !!el.getAttribute("aria-label")?.trim() || !!labelledby && labelledby !== contentId || !!el.getAttribute("title")?.trim() || !!textOf(el).trim() || !!el.querySelector("img[alt]:not([alt=''])");
}
function readText(el, spoken) {
  let text = "";
  for (const node of el.childNodes) {
    if (node.nodeType === Node.TEXT_NODE) {
      text += node.nodeValue;
    } else if (node.nodeType === Node.ELEMENT_NODE && !(spoken && isHiddenPart(node))) {
      const inner = readText(node, spoken);
      text += inner.trim() && apart(node, inner) ? ` ${inner} ` : inner;
    }
  }
  return text;
}
var isHiddenPart = (el) => el.hasAttribute("hidden") || el.getAttribute("aria-hidden") === "true";
var collapse = (text) => text.replace(/\s+/g, " ").trim();
var spokenText = (content) => collapse(readText(content, true));
function labelContent(el) {
  let written = null;
  const write = () => {
    const current = el.getAttribute("aria-label");
    if (current !== null && current !== written) {
      return;
    }
    const spoken = spokenText(el);
    const label = spoken === collapse(readText(el, false)) ? null : spoken;
    if (label === written) {
      return;
    }
    written = label;
    if (label === null) {
      el.removeAttribute("aria-label");
    } else {
      el.setAttribute("aria-label", label);
    }
  };
  write();
  const observer = new MutationObserver(write);
  observer.observe(el, {
    subtree: true,
    childList: true,
    characterData: true,
    attributeFilter: ["aria-hidden", "hidden"]
  });
  return () => {
    observer.disconnect();
    if (written !== null && el.getAttribute("aria-label") === written) {
      el.removeAttribute("aria-label");
    }
  };
}
function tooltipApiBody(context) {
  const { store, options } = context;
  const popup = createPopup(context, { preset: tooltipPreset });
  const { control, hover, group } = popup.internal;
  let pressed = false;
  let announcing = false;
  let wasOpen = store.get().open;
  store.subscribe(() => {
    const { open } = store.get();
    if (open === wasOpen) {
      return;
    }
    wasOpen = open;
    if (open) {
      store.set({ instant: !!group?.instant() });
    }
    if (open && announcing) {
      queueMicrotask(() => {
        const content = popup.internal.popup.element();
        if (content) {
          announce(spokenText(content), { doc: content.ownerDocument });
        }
      });
    }
    announcing = false;
  });
  function press(key, payload, event, el) {
    const by = openerOf(event);
    if (options().toggleable) {
      if (store.get().open && popup.internal.popup.opener() !== "hover") {
        return control.hide({ reason: "trigger-press", event });
      }
      if (options().disabled) {
        return;
      }
      announcing = !store.get().open;
      control.show({
        event,
        by,
        reason: "trigger-press",
        trigger: key,
        payload
      });
      return;
    }
    if (options().closeOnPress === false || el?.getAttribute("aria-disabled") === "true") {
      return;
    }
    hover?.clear();
    pressed = !!event && by !== "keyboard";
    control.hide({ reason: "trigger-press", event });
  }
  return {
    ...popup,
    internal: Object.assign(popup.internal, {
      tooltipPress: press,
      enter(event, key, payload) {
        if (!pressed) {
          hover?.enter(event, key, payload);
        }
      },
      leave(event) {
        pressed = false;
        hover?.leave(event);
      }
    })
  };
}
var tooltipApi = tooltipApiBody;
var tooltipPrimitive = /* @__PURE__ */ definePrimitive({
  name: "tooltip",
  options: {
    container: "value",
    open: "boolean",
    defaultOpen: "boolean",
    onOpenChange: "callback",
    onOpenChangeComplete: "callback",
    onPayloadChange: "callback",
    delay: "number",
    closeDelay: "number",
    disabled: "boolean",
    toggleable: "boolean",
    closeOnPress: "boolean",
    type: "string",
    shortcut: "string",
    controller: "value"
  },
  state: (options) => ({
    ...popupState(options),
    instant: false,
    unnamed: false,
    type: options.type,
    shortcut: options.shortcut,
    apple: initialApple()
  }),
  asleep: (options) => options.open === undefined && !options.defaultOpen && !options.controller,
  sync: (options) => ({
    ...options.open !== undefined && { open: options.open },
    type: options.type,
    shortcut: options.shortcut
  }),
  api: tooltipApi,
  slots: (slot) => {
    const trigger = popupTrigger(slot);
    const content = popupContent(slot);
    return {
      trigger: slot({
        ...trigger,
        props: { id: "id", payload: "value" },
        state: (state, { key }) => ({
          open: state.open && (state.trigger === null || state.trigger === key)
        }),
        attrs: (state, { id, key }) => {
          const active = state.trigger === null || state.trigger === key;
          const label = labels(state);
          return {
            type: "button",
            "aria-labelledby": label ? `${id}-content` : undefined,
            "aria-describedby": !label && active ? `${id}-content` : undefined,
            "aria-keyshortcuts": state.shortcut ? ariaKeyshortcuts(state.shortcut, state.apple) : undefined
          };
        },
        on: {
          ...trigger.on,
          pointerenter: (event, { api, key, props }) => api.internal.enter(event, key, props.payload),
          pointerleave: (event, { api }) => api.internal.leave(event)
        },
        press: ({ api, key, props, el }, event) => api.internal.tooltipPress(key, props.payload, event, el),
        bind: undefined,
        asleep(el, { key, store, id }) {
          if (dev) {
            checkName(el, "The trigger", { component: "tooltip", id });
          }
          const unbind = bindTrigger(store, key);
          trackInput();
          let bound = true;
          let unwatch;
          queueMicrotask(() => {
            const state = store.get();
            const change = {};
            if (state.trigger === key) {
              change.unnamed = !hasOwnName(el, `${id}-content`);
            }
            if (state.apple !== isApple()) {
              if (state.shortcut) {
                change.apple = isApple();
              } else if (bound) {
                unwatch = store.subscribe(() => {
                  if (store.get().shortcut) {
                    unwatch();
                    adoptPlatform(store);
                  }
                });
              }
            }
            if (change.unnamed !== undefined || change.apple !== undefined) {
              store.set(change);
            }
          });
          const unname = dev ? nameFrom(el, () => labels(store.get())) : undefined;
          if (el.matches(":disabled")) {
            warn("The trigger is a disabled button, which keyboard users can't reach, so they never see its tooltip. Use aria-disabled and ignore its presses instead, as the Tooltip docs show under Disabled buttons.", { component: "tooltip", id });
          }
          return () => {
            bound = false;
            unwatch?.();
            unname?.();
            unbind();
          };
        }
      }),
      content: slot({
        ...content,
        props: {
          side: "string",
          align: "string",
          sideOffset: "number",
          alignOffset: "number",
          collisionPadding: "number",
          container: "value",
          arrowPadding: "number",
          anchor: "string"
        },
        state: (state) => ({
          open: state.open,
          instant: state.instant,
          payload: state.payload
        }),
        role: "tooltip",
        present: () => true,
        attrs: (state, { id }) => ({
          ...popupContentAttrs(state, id),
          tabindex: undefined,
          "data-instant": state.instant ? "" : undefined
        }),
        asleep: (el) => labelContent(el),
        bind(el, part) {
          part.api.internal.group?.join();
          return content.bind(el, part);
        }
      }),
      arrow: popupArrow(slot),
      shortcut: shortcutSlot(slot, (state) => state.shortcut)
    };
  },
  agent: { actions: ["setOpen"] }
});
var tooltip = tooltipPrimitive;

// node_modules/@ui-sdk/solid/dist/tooltip.js
var parts3 = createParts(tooltip, { arrow: "div" });
var TooltipContext = createContext2(null);
var ContainerContext = createContext2(noContainer);
var TriggerContext = createContext2(null);
function useTooltip() {
  const context = useContext(TooltipContext);
  if (!context) {
    throw new Error("Tooltip parts must be used inside <Tooltip>.");
  }
  return context;
}
var Tooltip = /* @__PURE__ */ rootScope(function Tooltip2(props) {
  const options = omit(props, "children", "container");
  const tooltip2 = usePrimitive(tooltip, () => options);
  if (mayHaveProp(props, "controller")) {
    useControllerEntry(() => props.controller, tooltip2);
  }
  const hasContainer = providesContainer(props, ContainerContext);
  return providePrimitive(tooltip2, () => createComponent(TooltipContext, {
    value: tooltip2,
    get children() {
      return hasContainer ? createComponent(ContainerContext, {
        value: () => props.container,
        get children() {
          return props.children;
        }
      }) : props.children;
    }
  }));
});
function TooltipTrigger(props) {
  const nearest = useContext(TooltipContext);
  const rest = omit(props, "payload", "controller");
  const triggerProps = (id) => () => ({
    id,
    payload: props.payload
  });
  if (nearest && !mayHaveProp(props, "controller")) {
    return usePart(nearest, "trigger", triggerProps(createUniqueId()), rest, "button");
  }
  const tooltip = useControllerTarget(() => props.controller, nearest);
  return createComponent(TriggerContext, {
    value: { tooltip },
    get children() {
      return createComponent(Show, {
        get when() {
          return tooltip();
        },
        keyed: true,
        get fallback() {
          return renderStatic("button", () => ({
            attrs: {},
            state: { open: false }
          }), merge3(rest, { type: "button" }));
        },
        children: (tooltip2) => usePart(tooltip2, "trigger", triggerProps(createUniqueId()), rest, "button")
      });
    }
  });
}
function TooltipContent(props) {
  const tooltip = useTooltip();
  const target = resolvePopupContainer(props, useContext(ContainerContext));
  const content = () => ({
    side: props.side,
    align: props.align,
    sideOffset: props.sideOffset,
    alignOffset: props.alignOffset,
    collisionPadding: props.collisionPadding,
    arrowPadding: props.arrowPadding,
    anchor: props.anchor
  });
  const rest = omit(props, "side", "align", "sideOffset", "alignOffset", "collisionPadding", "arrowPadding", "anchor", "container");
  return renderPopup(() => usePart(tooltip, "content", content, rest, "div"), target);
}
var TooltipArrow = parts3.Arrow;

// figma/src/ui/api/plugin.ts
var PLUGIN_ID = "utsushi";
var FIGMA = "https://www.figma.com";
var last = 0;
var waiting = new Map;
window.addEventListener("message", (event) => {
  if (event.origin !== FIGMA)
    return;
  const answer = event.data?.pluginMessage;
  const hear = typeof answer?.id === "number" ? waiting.get(answer.id) : undefined;
  if (hear === undefined)
    return;
  waiting.delete(answer.id);
  hear(answer.answer);
});
function ask(kind, fields) {
  const id = ++last;
  return new Promise((resolve) => {
    waiting.set(id, resolve);
    const pluginMessage = { ...fields, id, ask: kind };
    window.parent.postMessage({ pluginMessage, pluginId: PLUGIN_ID }, FIGMA);
  });
}

// plugins/utsushi/protocol/index.ts
var PORT = 7468;
var ADDRESS = `http://localhost:${PORT}`;
var KEY_HEADER = "X-Utsushi-Key";
var VERSION_HEADER = "X-Utsushi-Version";
var FILE_HEADER = "X-Utsushi-File";
var EVENTS_PATH = "/api/events";
var MESSAGES_PATH = "/api/messages";
var ANSWERS_PATH = "/api/answers";
var COMMANDS_PATH = "/api/commands";
var TALK_PATH = "/api/talk";

// figma/src/ui/api/server.ts
class Refused extends Error {
}

class WrongVersion extends Error {
}
async function checked(response) {
  if (response.ok)
    return response;
  const said = await response.text();
  if (response.status === 401)
    throw new Refused(said);
  if (response.status === 409)
    throw new WrongVersion(said);
  throw new Error(`the server answered ${response.status}: ${said}`);
}
async function post(key, draft) {
  const response = await checked(await fetch(MESSAGES_PATH, {
    method: "POST",
    headers: { [KEY_HEADER]: key, "Content-Type": "application/json" },
    body: JSON.stringify(draft)
  }));
  const { id } = await response.json();
  return id;
}
async function answer(key, id, answer) {
  await checked(await fetch(ANSWERS_PATH, {
    method: "POST",
    headers: { [KEY_HEADER]: key, "Content-Type": "application/json" },
    body: JSON.stringify({ id, answer })
  }));
}
async function order(key, command) {
  await checked(await fetch(COMMANDS_PATH, {
    method: "POST",
    headers: { [KEY_HEADER]: key, "Content-Type": "application/json" },
    body: JSON.stringify({ command })
  }));
}
async function empty(key) {
  await checked(await fetch(TALK_PATH, { method: "DELETE", headers: { [KEY_HEADER]: key } }));
}
function eventOf(block) {
  const [, event, data] = /^event: (.*)\ndata: (.*)$/.exec(block);
  return { event, data: JSON.parse(data) };
}
async function* events(key, version, file) {
  const response = await checked(await fetch(EVENTS_PATH, {
    headers: {
      [KEY_HEADER]: key,
      [VERSION_HEADER]: String(version),
      [FILE_HEADER]: encodeURIComponent(file)
    }
  }));
  const reader = response.body.pipeThrough(new TextDecoderStream).getReader();
  let held = "";
  for (;; ) {
    const { done, value } = await reader.read();
    if (done)
      return;
    held += value;
    const blocks = held.split(`

`);
    held = blocks.pop();
    for (const block of blocks)
      yield eventOf(block);
  }
}

// node_modules/@solid-primitives/i18n/dist/index.js
var hasOwn3 = Object.prototype.hasOwnProperty;
var isDict = (value) => value != null && (value = Object.getPrototypeOf(value), value === Array.prototype || value === Object.prototype);
function visitDict(flatDict, dict, path) {
  for (const [key, value] of Object.entries(dict)) {
    const keyPath = `${path}.${key}`;
    flatDict[keyPath] = value;
    isDict(value) && visitDict(flatDict, value, keyPath);
  }
}
function flatten2(dict) {
  const flatDict = { ...dict };
  for (const [key, value] of Object.entries(dict))
    isDict(value) && visitDict(flatDict, value, key);
  return flatDict;
}
var identityResolveTemplate = (v) => v;
function translator(dict, resolveTemplate = identityResolveTemplate, onMissingKey) {
  return (path, ...args) => {
    if (path[0] === ".")
      path = path.slice(1);
    const currentDict = dict();
    const value = currentDict != null && hasOwn3.call(currentDict, path) ? currentDict[path] : undefined;
    switch (typeof value) {
      case "function":
        return value(...args);
      case "string":
        return resolveTemplate(value, args[0]);
      case "undefined":
        return currentDict !== undefined && onMissingKey ? onMissingKey(path, ...args) : value;
      default:
        return value;
    }
  };
}

// figma/src/ui/i18n/en.ts
var en = {
  header: {
    system: "System",
    light: "Light",
    dark: "Dark",
    scheme: (inUse, next) => `Scheme: ${inUse} (click for ${next})`,
    language: (inUse, next) => `Language: ${inUse} (click for ${next})`,
    languageCode: "EN",
    emptyTalk: "Empty the talk (Claude Code keeps its conversation)"
  },
  context: {
    unknown: "Context not yet known",
    used: "Context used",
    said: (tokens, percent, isFull) => `${tokens} tokens, ${percent}% of the context window${isFull ? ", time to compact" : ""}`,
    hint: (said) => `Context used: ${said}`,
    menu: "Context used, compact or clear conversation",
    compact: "Compact conversation",
    compactDoes: "Summarizes the conversation so far to free up context.",
    compactWaits: "Compacts once Claude Code is idle",
    compacting: "Compacting",
    clear: "Clear conversation",
    clearDoes: "Starts a new conversation, and empties the talk in this plugin.",
    clearWaits: "Clears once Claude Code is idle",
    clearing: "Clearing"
  },
  talk: {
    working: "Claude Code got the message and works on it"
  },
  status: {
    connecting: "Connecting to Claude Code…",
    refused: "Utsushi's server refused the key that the plugin kept. ",
    askKey: "Paste the key that /utsushi:up gave in Claude Code.",
    wrongVersion: (said) => `${said}. Import the plugin again in the Figma desktop app, from the manifest that /utsushi:up named, and open it again.`,
    lost: (said) => `Utsushi's server stopped answering: ${said}. Run /utsushi:up in Claude Code in your project, then open this plugin again.`,
    ended: "the server ended the connection"
  },
  key: {
    label: "Key",
    placeholder: "Paste the key",
    button: "Connect"
  },
  message: {
    label: "Message to Claude Code",
    placeholder: "Message",
    button: "Send",
    or: " or ",
    toSend: "to send",
    forNewLine: "for a new line",
    unread: (why) => `Claude Code's keys can't be read, so the button sends: ${why}`
  },
  actions: {
    label: "Ask Claude Code",
    refactor: "Refactor",
    implement: "Implement",
    sends: {
      refactor: "Organize the selected frames into this file's variables, styles, and components with their look kept, as the skill utsushi:organize leads.",
      implement: "Write the selected layers as HTML and CSS."
    },
    which: (action) => `Which layers to ${action.toLowerCase()}? Pick one, or select them in Figma.`,
    cancel: "Cancel"
  },
  grip: "Drag to resize"
};
var en_default = en;

// figma/src/ui/i18n/ja.ts
var ja = {
  header: {
    system: "システム",
    light: "ライト",
    dark: "ダーク",
    scheme: (inUse, next) => `配色: ${inUse}（クリックで${next}に切り替え）`,
    language: (inUse, next) => `言語: ${inUse}（クリックで ${next} に切り替え）`,
    languageCode: "JP",
    emptyTalk: "トークを空にする（Claude Code の会話は残ります）"
  },
  context: {
    unknown: "コンテキスト使用量はまだ不明",
    used: "コンテキスト使用量",
    said: (tokens, percent, isFull) => `${tokens} トークン コンテキストウィンドウの ${percent}%${isFull ? "。そろそろ圧縮してください" : ""}`,
    hint: (said) => `コンテキスト使用量: ${said}`,
    menu: "コンテキスト使用量 会話の圧縮・クリア",
    compact: "会話を圧縮",
    compactDoes: "ここまでの会話を要約して コンテキストを空けます。",
    compactWaits: "Claude Code が空いたら圧縮します",
    compacting: "圧縮中",
    clear: "会話をクリア",
    clearDoes: "新しい会話を始めて このプラグインのトークを空にします。",
    clearWaits: "Claude Code が空いたらクリアします",
    clearing: "クリア中"
  },
  talk: {
    working: "Claude Code がメッセージを受け取り 取り組んでいます"
  },
  status: {
    connecting: "Claude Code に接続中…",
    refused: "Utsushi のサーバーが プラグインの覚えていたキーを拒否しました。",
    askKey: "Claude Code で /utsushi:up が出したキーを貼り付けてください。",
    wrongVersion: (said) => `${said}。Figma デスクトップアプリで /utsushi:up が示したマニフェストからプラグインを取り込み直し 開き直してください。`,
    lost: (said) => `Utsushi のサーバーが応答しなくなりました: ${said}。プロジェクトの Claude Code で /utsushi:up を実行し このプラグインを開き直してください。`,
    ended: "サーバーが接続を切りました"
  },
  key: {
    label: "キー",
    placeholder: "キーを貼り付け",
    button: "接続"
  },
  message: {
    label: "Claude Code へのメッセージ",
    placeholder: "メッセージ",
    button: "送信",
    or: " または ",
    toSend: "で送信",
    forNewLine: "で改行",
    unread: (why) => `Claude Code のキーを読めないため ボタンで送信します: ${why}`
  },
  actions: {
    label: "Claude Code に頼む",
    refactor: "整理",
    implement: "実装",
    sends: {
      refactor: "選択したフレームを見た目を保ったままこのファイルの変数・スタイル・コンポーネントに整理してください。スキル utsushi:organize に沿って進めてください。",
      implement: "選択したレイヤーを HTML と CSS で書いてください。"
    },
    which: (action) => `どのレイヤーを${action}しますか？ 1つ選ぶか Figma で選択してください。`,
    cancel: "キャンセル"
  },
  grip: "ドラッグしてサイズを変更"
};
var ja_default = ja;

// figma/src/ui/i18n/language.ts
var LANGUAGES = ["en", "ja"];
var LANGUAGE_NAMES = {
  en: "English",
  ja: "日本語"
};
var DICTIONARIES = { en: flatten2(en_default), ja: flatten2(ja_default) };
function browsersLanguage() {
  return /^ja(-|$)/i.test(navigator.language) ? "ja" : "en";
}
var [picked, setPicked] = createSignal2(undefined);
function language() {
  return picked() ?? browsersLanguage();
}
function nameDocument(name) {
  document.documentElement.lang = name;
}
nameDocument(browsersLanguage());
function setLanguage(name) {
  setPicked(name);
  nameDocument(name ?? browsersLanguage());
}
function nextLanguage(name) {
  return LANGUAGES[(LANGUAGES.indexOf(name) + 1) % LANGUAGES.length];
}
var t = translator(() => DICTIONARIES[language()]);

// figma/src/ui/state/keys.ts
var [keys, setKeys] = createSignal2({ submit: [], newline: [] });
function takeKeys(told) {
  setKeys(told);
}
function known() {
  const told = keys();
  return "unread" in told ? { submit: [], newline: [] } : told;
}
function actionOf(event) {
  if (isComposing(event))
    return;
  if (known().submit.some((keystroke) => matchesShortcut(event, keystroke)))
    return "send";
  if (known().newline.some((keystroke) => matchesShortcut(event, keystroke)))
    return "newline";
  return;
}
function keysShown() {
  const { submit, newline } = known();
  return {
    send: submit.map((keystroke) => formatShortcut(keystroke)),
    newline: newline.map((keystroke) => formatShortcut(keystroke))
  };
}
function keysUnread() {
  const told = keys();
  return "unread" in told ? told.unread : undefined;
}

// figma/src/ui/state/preferences.ts
var SCHEMES = ["system", "light", "dark"];
var current = {};
var scheme = createColorScheme({ global: true });
function prefer(change) {
  current = { ...current, ...change };
  ask("keep-preferences", { preferences: current });
}
function restorePreferences(kept) {
  current = kept;
  if (kept.scheme !== undefined)
    scheme.set(kept.scheme, { reason: "restore" });
  setLanguage(kept.language);
}
function nextScheme(name) {
  return SCHEMES[(SCHEMES.indexOf(name) + 1) % SCHEMES.length];
}
function useScheme() {
  const state = usePreference(scheme);
  const inUse = () => state().value;
  return [
    inUse,
    () => {
      const next = nextScheme(inUse());
      scheme.set(next);
      prefer({ scheme: next });
    }
  ];
}
function useLanguage() {
  return [
    language,
    () => {
      const next = nextLanguage(language());
      setLanguage(next);
      prefer({ language: next });
    }
  ];
}

// figma/src/ui/state/conversation.ts
var [entries, setEntries] = createSignal2([]);
var [status, setStatus] = createSignal2({ is: "connecting" });
var [session2, setSession] = createSignal2({ isBusy: false });
var key = "";
function noticeOf(status) {
  if (status.is === "connecting")
    return t("status.connecting");
  if (status.is === "asking-key") {
    const refused = status.isRefused ? t("status.refused") : "";
    return `${refused}${t("status.askKey")}`;
  }
  if (status.is === "wrong-version")
    return t("status.wrongVersion", status.said);
  if (status.is === "lost")
    return t("status.lost", status.said);
  return;
}
function statusOf(error) {
  if (error instanceof Refused)
    return { is: "asking-key", isRefused: true };
  if (error instanceof WrongVersion)
    return { is: "wrong-version", said: error.message };
  if (error instanceof TypeError)
    return { is: "lost", said: error.message };
  throw error;
}
async function carry({ id, ...asked }) {
  const { ask: kind, ...fields } = asked;
  const answered = await ask(kind, fields);
  try {
    await answer(key, id, answered);
  } catch (error) {
    setStatus(statusOf(error));
  }
}
function hear(event) {
  if (event.event === "ready") {
    setEntries(event.data.entries);
    takeKeys(event.data.keys);
    setSession(event.data.session);
    setStatus({ is: "connected" });
  } else if (event.event === "message") {
    const message = event.data;
    setEntries((all) => [...all, message]);
  } else if (event.event === "interim") {
    const { id, interim } = event.data;
    setEntries((all) => all.map((entry) => entry.id === id ? { ...entry, interim } : entry));
  } else if (event.event === "reply") {
    const { id, reply } = event.data;
    setEntries((all) => all.map((entry) => entry.id === id ? { ...entry, reply } : entry));
  } else if (event.event === "emptied") {
    setEntries(event.data.entries);
  } else if (event.event === "session") {
    setSession(event.data);
  } else
    carry(event.data);
}
async function connect2() {
  setStatus({ is: "connecting" });
  setEntries([]);
  const hello = await ask("hello", {});
  restorePreferences(hello.preferences ?? {});
  if (hello.key === null) {
    setStatus({ is: "asking-key", isRefused: false });
    return;
  }
  key = hello.key;
  try {
    for await (const event of events(key, hello.version, hello.file))
      hear(event);
    setStatus({ is: "lost", said: t("status.ended") });
  } catch (error) {
    setStatus(statusOf(error));
  }
}
async function giveKey(given) {
  await ask("keep-key", { key: given.trim() });
  await connect2();
}
async function send(text) {
  const { file, layers } = await ask("selection", {});
  try {
    await post(key, { text, file, layers });
  } catch (error) {
    setStatus(statusOf(error));
  }
}
async function command(command) {
  try {
    await order(key, command);
  } catch (error) {
    setStatus(statusOf(error));
  }
}
async function emptyTalk() {
  try {
    await empty(key);
  } catch (error) {
    setStatus(statusOf(error));
  }
}

// node_modules/lucide/dist/esm/icons/eraser.mjs
var Eraser = [
  [
    "path",
    {
      d: "M21 21H8a2 2 0 0 1-1.42-.587l-3.994-3.999a2 2 0 0 1 0-2.828l10-10a2 2 0 0 1 2.829 0l5.999 6a2 2 0 0 1 0 2.828L12.834 21"
    }
  ],
  ["path", { d: "m5.082 11.09 8.828 8.828" }]
];

// node_modules/lucide/dist/esm/icons/globe.mjs
var Globe = [
  ["circle", { cx: "12", cy: "12", r: "10" }],
  ["path", { d: "M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" }],
  ["path", { d: "M2 12h20" }]
];

// node_modules/lucide/dist/esm/icons/monitor.mjs
var Monitor = [
  ["rect", { width: "20", height: "14", x: "2", y: "3", rx: "2" }],
  ["line", { x1: "8", x2: "16", y1: "21", y2: "21" }],
  ["line", { x1: "12", x2: "12", y1: "17", y2: "21" }]
];

// node_modules/lucide/dist/esm/icons/moon.mjs
var Moon = [
  [
    "path",
    {
      d: "M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401"
    }
  ]
];

// node_modules/lucide/dist/esm/icons/sun.mjs
var Sun = [
  ["circle", { cx: "12", cy: "12", r: "4" }],
  ["path", { d: "M12 2v2" }],
  ["path", { d: "M12 20v2" }],
  ["path", { d: "m4.93 4.93 1.41 1.41" }],
  ["path", { d: "m17.66 17.66 1.41 1.41" }],
  ["path", { d: "M2 12h2" }],
  ["path", { d: "M20 12h2" }],
  ["path", { d: "m6.34 17.66-1.41 1.41" }],
  ["path", { d: "m19.07 4.93-1.41 1.41" }]
];
// figma/src/ui/Icons.tsx
var _tmpl$3 = /* @__PURE__ */ template(`<svg class=icon viewBox="0 0 24 24"fill=none stroke=currentColor stroke-width=2 stroke-linecap=round stroke-linejoin=round aria-hidden=true>`);
function Icon(props) {
  var _el$ = _tmpl$3();
  insert(_el$, createComponent(For, {
    get each() {
      return props.drawing;
    },
    children: (shape) => {
      const Shape = dynamic(() => shape[0]);
      return createComponent(Shape, merge3(() => {
        return shape[1];
      }));
    }
  }));
  return _el$;
}
var Sun2 = () => createComponent(Icon, { drawing: Sun });
var Moon2 = () => createComponent(Icon, { drawing: Moon });
var Screen = () => createComponent(Icon, { drawing: Monitor });
var Globe2 = () => createComponent(Icon, { drawing: Globe });
var Eraser2 = () => createComponent(Icon, { drawing: Eraser });

// node_modules/@ungap/structured-clone/esm/types.js
var VOID = -1;
var PRIMITIVE = 0;
var ARRAY = 1;
var OBJECT = 2;
var DATE = 3;
var REGEXP = 4;
var MAP = 5;
var SET = 6;
var ERROR = 7;
var BIGINT = 8;

// node_modules/@ungap/structured-clone/esm/deserialize.js
var { defineProperty } = Object;
var env = typeof self === "object" ? self : globalThis;
var guard = (name, init) => {
  switch (name) {
    case "Function":
    case "SharedWorker":
    case "Worker":
    case "eval":
    case "setInterval":
    case "setTimeout":
      throw new TypeError("unable to deserialize " + name);
  }
  return new env[name](init);
};
var deserializer = ($, _) => {
  const as = (out, index) => {
    $.set(index, out);
    return out;
  };
  const unpair = (index) => {
    if ($.has(index))
      return $.get(index);
    const [type, value] = _[index];
    switch (type) {
      case PRIMITIVE:
      case VOID:
        return as(value, index);
      case ARRAY: {
        const arr = as([], index);
        for (const index of value)
          arr.push(unpair(index));
        return arr;
      }
      case OBJECT: {
        const object = as({}, index);
        for (const [key, index] of value) {
          const k = unpair(key), value = unpair(index);
          if (k === "__proto__")
            defineProperty(object, k, {
              value,
              configurable: true,
              enumerable: true,
              writable: true
            });
          else
            object[k] = value;
        }
        return object;
      }
      case DATE:
        return as(new Date(value), index);
      case REGEXP: {
        const { source, flags } = value;
        return as(new RegExp(source, flags), index);
      }
      case MAP: {
        const map = as(new Map, index);
        for (const [key, index] of value)
          map.set(unpair(key), unpair(index));
        return map;
      }
      case SET: {
        const set = as(new Set, index);
        for (const index of value)
          set.add(unpair(index));
        return set;
      }
      case ERROR: {
        const { name, message } = value;
        return as(typeof env[name] === "function" ? guard(name, message) : new Error(message), index);
      }
      case BIGINT:
        return as(BigInt(value), index);
      case "BigInt":
        return as(Object(BigInt(value)), index);
      case "ArrayBuffer":
        return as(new Uint8Array(value).buffer, value);
      case "DataView": {
        const { buffer } = new Uint8Array(value);
        return as(new DataView(buffer), value);
      }
      case "-0":
        return -0;
    }
    return as(guard(type, value), index);
  };
  return unpair;
};
var deserialize = (serialized) => deserializer(new Map, serialized)(0);

// node_modules/@ungap/structured-clone/esm/serialize.js
var EMPTY2 = "";
var { toString } = {};
var { keys: keys2, is } = Object;
var typeOf = (value) => {
  const type = typeof value;
  if (type !== "object" || !value)
    return [PRIMITIVE, type];
  const asString = toString.call(value).slice(8, -1);
  switch (asString) {
    case "Array":
      return [ARRAY, EMPTY2];
    case "Object":
      return [OBJECT, EMPTY2];
    case "Date":
      return [DATE, EMPTY2];
    case "RegExp":
      return [REGEXP, EMPTY2];
    case "Map":
      return [MAP, EMPTY2];
    case "Set":
      return [SET, EMPTY2];
    case "DataView":
      return [ARRAY, asString];
  }
  if (asString.includes("Array"))
    return [ARRAY, asString];
  if (value instanceof Error)
    return [ERROR, value.name || "Error"];
  return [OBJECT, asString];
};
var shouldSkip = ([TYPE, type]) => TYPE === PRIMITIVE && (type === "function" || type === "symbol");
var serializer = (strict, json, $, _) => {
  const as = (out, value) => {
    const index = _.push(out) - 1;
    $.set(value, index);
    return index;
  };
  const pair = (value) => {
    if ($.has(value))
      return $.get(value);
    let [TYPE, type] = typeOf(value);
    switch (TYPE) {
      case PRIMITIVE: {
        let entry = value;
        switch (type) {
          case "bigint":
            TYPE = BIGINT;
            entry = value.toString();
            break;
          case "number":
            if (!value && is(value, -0))
              return _.push(["-0"]) - 1;
            break;
          case "function":
          case "symbol":
            if (strict)
              throw new TypeError("unable to serialize " + type);
            entry = null;
            break;
          case "undefined":
            return as([VOID], value);
        }
        return as([TYPE, entry], value);
      }
      case ARRAY: {
        if (type) {
          let spread = value;
          if (type === "DataView") {
            spread = new Uint8Array(value.buffer);
          } else if (type === "ArrayBuffer") {
            spread = new Uint8Array(value);
          }
          return as([type, [...spread]], value);
        }
        const arr = [];
        const index = as([TYPE, arr], value);
        for (const entry of value)
          arr.push(pair(entry));
        return index;
      }
      case OBJECT: {
        if (type) {
          switch (type) {
            case "BigInt":
              return as([type, value.toString()], value);
            case "Boolean":
            case "Number":
            case "String":
              return as([type, value.valueOf()], value);
          }
        }
        if (json && "toJSON" in value)
          return pair(value.toJSON());
        const entries = [];
        const index = as([TYPE, entries], value);
        for (const key of keys2(value)) {
          if (strict || !shouldSkip(typeOf(value[key])))
            entries.push([pair(key), pair(value[key])]);
        }
        return index;
      }
      case DATE:
        return as([TYPE, isNaN(value.getTime()) ? EMPTY2 : value.toISOString()], value);
      case REGEXP: {
        const { source, flags } = value;
        return as([TYPE, { source, flags }], value);
      }
      case MAP: {
        const entries = [];
        const index = as([TYPE, entries], value);
        for (const [key, entry] of value) {
          if (strict || !(shouldSkip(typeOf(key)) || shouldSkip(typeOf(entry))))
            entries.push([pair(key), pair(entry)]);
        }
        return index;
      }
      case SET: {
        const entries = [];
        const index = as([TYPE, entries], value);
        for (const entry of value) {
          if (strict || !shouldSkip(typeOf(entry)))
            entries.push(pair(entry));
        }
        return index;
      }
    }
    const { message } = value;
    return as([TYPE, { name: type, message }], value);
  };
  return pair;
};
var serialize = (value, { json, lossy } = {}) => {
  const _ = [];
  return serializer(!(json || lossy), !!json, new Map, _)(value), _;
};

// node_modules/@ungap/structured-clone/esm/index.js
var esm_default = typeof structuredClone === "function" ? (any, options) => options && (("json" in options) || ("lossy" in options)) ? deserialize(serialize(any, options)) : structuredClone(any) : (any, options) => deserialize(serialize(any, options));

// node_modules/unist-util-position/lib/index.js
var pointEnd = point("end");
var pointStart = point("start");
function point(type) {
  return point;
  function point(node) {
    const point = node && node.position && node.position[type] || {};
    if (typeof point.line === "number" && point.line > 0 && typeof point.column === "number" && point.column > 0) {
      return {
        line: point.line,
        column: point.column,
        offset: typeof point.offset === "number" && point.offset > -1 ? point.offset : undefined
      };
    }
  }
}
function position2(node) {
  const start = pointStart(node);
  const end = pointEnd(node);
  if (start && end) {
    return { start, end };
  }
}
// node_modules/hast-util-sanitize/lib/schema.js
var aria = ["ariaDescribedBy", "ariaLabel", "ariaLabelledBy"];
var defaultSchema = {
  ancestors: {
    tbody: ["table"],
    td: ["table"],
    th: ["table"],
    thead: ["table"],
    tfoot: ["table"],
    tr: ["table"]
  },
  attributes: {
    a: [
      ...aria,
      "dataFootnoteBackref",
      "dataFootnoteRef",
      ["className", "data-footnote-backref"],
      "href"
    ],
    blockquote: ["cite"],
    code: [["className", /^language-./]],
    del: ["cite"],
    div: ["itemScope", "itemType"],
    dl: [...aria],
    h2: [["className", "sr-only"]],
    img: [...aria, "longDesc", "src"],
    input: [
      ["disabled", true],
      ["type", "checkbox"]
    ],
    ins: ["cite"],
    li: [["className", "task-list-item"]],
    ol: [...aria, ["className", "contains-task-list"]],
    q: ["cite"],
    section: ["dataFootnotes", ["className", "footnotes"]],
    source: ["srcSet"],
    summary: [...aria],
    table: [...aria],
    ul: [...aria, ["className", "contains-task-list"]],
    "*": [
      "abbr",
      "accept",
      "acceptCharset",
      "accessKey",
      "action",
      "align",
      "alt",
      "axis",
      "border",
      "cellPadding",
      "cellSpacing",
      "char",
      "charOff",
      "charSet",
      "checked",
      "clear",
      "colSpan",
      "color",
      "cols",
      "compact",
      "coords",
      "dateTime",
      "dir",
      "encType",
      "frame",
      "hSpace",
      "headers",
      "height",
      "hrefLang",
      "htmlFor",
      "id",
      "isMap",
      "itemProp",
      "label",
      "lang",
      "maxLength",
      "media",
      "method",
      "multiple",
      "name",
      "noHref",
      "noShade",
      "noWrap",
      "open",
      "prompt",
      "readOnly",
      "rev",
      "rowSpan",
      "rows",
      "rules",
      "scope",
      "selected",
      "shape",
      "size",
      "span",
      "start",
      "summary",
      "tabIndex",
      "title",
      "useMap",
      "vAlign",
      "value",
      "width"
    ]
  },
  clobber: ["ariaDescribedBy", "ariaLabelledBy", "id", "name"],
  clobberPrefix: "user-content-",
  protocols: {
    cite: ["http", "https"],
    href: ["http", "https", "irc", "ircs", "mailto", "xmpp"],
    longDesc: ["http", "https"],
    src: ["http", "https"]
  },
  required: {
    input: { disabled: true, type: "checkbox" }
  },
  strip: ["script"],
  tagNames: [
    "a",
    "b",
    "blockquote",
    "br",
    "code",
    "dd",
    "del",
    "details",
    "div",
    "dl",
    "dt",
    "em",
    "h1",
    "h2",
    "h3",
    "h4",
    "h5",
    "h6",
    "hr",
    "i",
    "img",
    "input",
    "ins",
    "kbd",
    "li",
    "ol",
    "p",
    "picture",
    "pre",
    "q",
    "rp",
    "rt",
    "ruby",
    "s",
    "samp",
    "section",
    "source",
    "span",
    "strike",
    "strong",
    "sub",
    "summary",
    "sup",
    "table",
    "tbody",
    "td",
    "tfoot",
    "th",
    "thead",
    "tr",
    "tt",
    "ul",
    "var"
  ]
};

// node_modules/hast-util-sanitize/lib/index.js
var own = {}.hasOwnProperty;
function sanitize(node, options) {
  let result = { type: "root", children: [] };
  const state = {
    schema: options ? { ...defaultSchema, ...options } : defaultSchema,
    stack: []
  };
  const replace = transform(state, node);
  if (replace) {
    if (Array.isArray(replace)) {
      if (replace.length === 1) {
        result = replace[0];
      } else {
        result.children = replace;
      }
    } else {
      result = replace;
    }
  }
  return result;
}
function transform(state, node) {
  if (node && typeof node === "object") {
    const unsafe = node;
    const type = typeof unsafe.type === "string" ? unsafe.type : "";
    switch (type) {
      case "comment": {
        return comment(state, unsafe);
      }
      case "doctype": {
        return doctype(state, unsafe);
      }
      case "element": {
        return element(state, unsafe);
      }
      case "root": {
        return root(state, unsafe);
      }
      case "text": {
        return text(state, unsafe);
      }
      default:
    }
  }
}
function comment(state, unsafe) {
  if (state.schema.allowComments) {
    const result = typeof unsafe.value === "string" ? unsafe.value : "";
    const index = result.indexOf("-->");
    const value = index < 0 ? result : result.slice(0, index);
    const node = { type: "comment", value };
    patch(node, unsafe);
    return node;
  }
}
function doctype(state, unsafe) {
  if (state.schema.allowDoctypes) {
    const node = { type: "doctype" };
    patch(node, unsafe);
    return node;
  }
}
function element(state, unsafe) {
  const name = typeof unsafe.tagName === "string" ? unsafe.tagName : "";
  state.stack.push(name);
  const content = children2(state, unsafe.children);
  const properties_ = properties(state, unsafe.properties);
  state.stack.pop();
  let safeElement = false;
  if (name && name !== "*" && (!state.schema.tagNames || state.schema.tagNames.includes(name))) {
    safeElement = true;
    if (state.schema.ancestors && own.call(state.schema.ancestors, name)) {
      const ancestors = state.schema.ancestors[name];
      let index = -1;
      safeElement = false;
      while (++index < ancestors.length) {
        if (state.stack.includes(ancestors[index])) {
          safeElement = true;
        }
      }
    }
  }
  if (!safeElement) {
    return state.schema.strip && !state.schema.strip.includes(name) ? content : undefined;
  }
  const node = {
    type: "element",
    tagName: name,
    properties: properties_,
    children: content
  };
  patch(node, unsafe);
  return node;
}
function root(state, unsafe) {
  const content = children2(state, unsafe.children);
  const node = { type: "root", children: content };
  patch(node, unsafe);
  return node;
}
function text(_, unsafe) {
  const value = typeof unsafe.value === "string" ? unsafe.value : "";
  const node = { type: "text", value };
  patch(node, unsafe);
  return node;
}
function children2(state, children) {
  const results = [];
  if (Array.isArray(children)) {
    const childrenUnknown = children;
    let index = -1;
    while (++index < childrenUnknown.length) {
      const value = transform(state, childrenUnknown[index]);
      if (value) {
        if (Array.isArray(value)) {
          results.push(...value);
        } else {
          results.push(value);
        }
      }
    }
  }
  return results;
}
function properties(state, properties) {
  const tagName = state.stack[state.stack.length - 1];
  const attributes = state.schema.attributes;
  const required = state.schema.required;
  const specific = attributes && own.call(attributes, tagName) ? attributes[tagName] : undefined;
  const defaults = attributes && own.call(attributes, "*") ? attributes["*"] : undefined;
  const properties_ = properties && typeof properties === "object" ? properties : {};
  const result = {};
  let key;
  for (key in properties_) {
    if (own.call(properties_, key)) {
      const unsafe = properties_[key];
      let safe = propertyValue(state, findDefinition(specific, key), key, unsafe);
      if (safe === null || safe === undefined) {
        safe = propertyValue(state, findDefinition(defaults, key), key, unsafe);
      }
      if (safe !== null && safe !== undefined) {
        result[key] = safe;
      }
    }
  }
  if (required && own.call(required, tagName)) {
    const properties = required[tagName];
    for (key in properties) {
      if (own.call(properties, key) && !own.call(result, key)) {
        result[key] = properties[key];
      }
    }
  }
  return result;
}
function propertyValue(state, definition, key, value) {
  return definition ? Array.isArray(value) ? propertyValueMany(state, definition, key, value) : propertyValuePrimitive(state, definition, key, value) : undefined;
}
function propertyValueMany(state, definition, key, values) {
  let index = -1;
  const result = [];
  while (++index < values.length) {
    const value = propertyValuePrimitive(state, definition, key, values[index]);
    if (typeof value === "number" || typeof value === "string") {
      result.push(value);
    }
  }
  return result;
}
function propertyValuePrimitive(state, definition, key, value) {
  if (typeof value !== "boolean" && typeof value !== "number" && typeof value !== "string") {
    return;
  }
  if (!safeProtocol(state, key, value)) {
    return;
  }
  if (typeof definition === "object" && definition.length > 1) {
    let ok = false;
    let index = 0;
    while (++index < definition.length) {
      const allowed = definition[index];
      if (allowed && typeof allowed === "object" && "flags" in allowed) {
        if (allowed.test(String(value))) {
          ok = true;
          break;
        }
      } else if (allowed === value) {
        ok = true;
        break;
      }
    }
    if (!ok)
      return;
  }
  return state.schema.clobber && state.schema.clobberPrefix && state.schema.clobber.includes(key) ? state.schema.clobberPrefix + value : value;
}
function safeProtocol(state, key, value) {
  const protocols = state.schema.protocols && own.call(state.schema.protocols, key) ? state.schema.protocols[key] : undefined;
  if (!protocols || protocols.length === 0) {
    return true;
  }
  const url = String(value);
  const colon = url.indexOf(":");
  const questionMark = url.indexOf("?");
  const numberSign = url.indexOf("#");
  const slash = url.indexOf("/");
  if (colon < 0 || slash > -1 && colon > slash || questionMark > -1 && colon > questionMark || numberSign > -1 && colon > numberSign) {
    return true;
  }
  let index = -1;
  while (++index < protocols.length) {
    const protocol = protocols[index];
    if (colon === protocol.length && url.slice(0, protocol.length) === protocol) {
      return true;
    }
  }
  return false;
}
function patch(node, unsafe) {
  const cleanPosition = position2(unsafe);
  if (unsafe.data) {
    node.data = esm_default(unsafe.data);
  }
  if (cleanPosition)
    node.position = cleanPosition;
}
function findDefinition(definitions, key) {
  let dataDefault;
  let index = -1;
  if (definitions) {
    while (++index < definitions.length) {
      const entry = definitions[index];
      const name = typeof entry === "string" ? entry : entry[0];
      if (name === key) {
        return entry;
      }
      if (name === "data*")
        dataDefault = entry;
    }
  }
  if (key.length > 4 && key.slice(0, 4).toLowerCase() === "data") {
    return dataDefault;
  }
}
// node_modules/html-void-elements/index.js
var htmlVoidElements = [
  "area",
  "base",
  "basefont",
  "bgsound",
  "br",
  "col",
  "command",
  "embed",
  "frame",
  "hr",
  "image",
  "img",
  "input",
  "keygen",
  "link",
  "meta",
  "param",
  "source",
  "track",
  "wbr"
];

// node_modules/property-information/lib/util/schema.js
class Schema {
  constructor(property, normal, space) {
    this.normal = normal;
    this.property = property;
    if (space) {
      this.space = space;
    }
  }
}
Schema.prototype.normal = {};
Schema.prototype.property = {};
Schema.prototype.space = undefined;

// node_modules/property-information/lib/util/merge.js
function merge4(definitions, space) {
  const property = {};
  const normal = {};
  for (const definition of definitions) {
    Object.assign(property, definition.property);
    Object.assign(normal, definition.normal);
  }
  return new Schema(property, normal, space);
}

// node_modules/property-information/lib/normalize.js
function normalize4(value) {
  return value.toLowerCase();
}

// node_modules/property-information/lib/util/info.js
class Info {
  constructor(property, attribute) {
    this.attribute = attribute;
    this.property = property;
  }
}
Info.prototype.attribute = "";
Info.prototype.booleanish = false;
Info.prototype.boolean = false;
Info.prototype.commaOrSpaceSeparated = false;
Info.prototype.commaSeparated = false;
Info.prototype.defined = false;
Info.prototype.mustUseProperty = false;
Info.prototype.number = false;
Info.prototype.overloadedBoolean = false;
Info.prototype.property = "";
Info.prototype.spaceSeparated = false;
Info.prototype.space = undefined;

// node_modules/property-information/lib/util/types.js
var powers = 0;
var boolean = increment();
var booleanish = increment();
var overloadedBoolean = increment();
var number = increment();
var spaceSeparated = increment();
var commaSeparated = increment();
var commaOrSpaceSeparated = increment();
function increment() {
  return 2 ** ++powers;
}

// node_modules/property-information/lib/util/defined-info.js
var checks = Object.keys(exports_types);

class DefinedInfo extends Info {
  constructor(property, attribute, mask, space) {
    let index = -1;
    super(property, attribute);
    mark(this, "space", space);
    if (typeof mask === "number") {
      while (++index < checks.length) {
        const check = checks[index];
        mark(this, checks[index], (mask & exports_types[check]) === exports_types[check]);
      }
    }
  }
}
DefinedInfo.prototype.defined = true;
function mark(values, key, value) {
  if (value) {
    values[key] = value;
  }
}

// node_modules/property-information/lib/util/create.js
function create2(definition) {
  const properties = {};
  const normals = {};
  for (const [property, value] of Object.entries(definition.properties)) {
    const info = new DefinedInfo(property, definition.transform(definition.attributes || {}, property), value, definition.space);
    if (definition.mustUseProperty && definition.mustUseProperty.includes(property)) {
      info.mustUseProperty = true;
    }
    properties[property] = info;
    normals[normalize4(property)] = property;
    normals[normalize4(info.attribute)] = property;
  }
  return new Schema(properties, normals, definition.space);
}

// node_modules/property-information/lib/aria.js
var aria2 = create2({
  properties: {
    ariaActiveDescendant: null,
    ariaAtomic: booleanish,
    ariaAutoComplete: null,
    ariaBusy: booleanish,
    ariaChecked: booleanish,
    ariaColCount: number,
    ariaColIndex: number,
    ariaColSpan: number,
    ariaControls: spaceSeparated,
    ariaCurrent: null,
    ariaDescribedBy: spaceSeparated,
    ariaDetails: null,
    ariaDisabled: booleanish,
    ariaDropEffect: spaceSeparated,
    ariaErrorMessage: null,
    ariaExpanded: booleanish,
    ariaFlowTo: spaceSeparated,
    ariaGrabbed: booleanish,
    ariaHasPopup: null,
    ariaHidden: booleanish,
    ariaInvalid: null,
    ariaKeyShortcuts: null,
    ariaLabel: null,
    ariaLabelledBy: spaceSeparated,
    ariaLevel: number,
    ariaLive: null,
    ariaModal: booleanish,
    ariaMultiLine: booleanish,
    ariaMultiSelectable: booleanish,
    ariaOrientation: null,
    ariaOwns: spaceSeparated,
    ariaPlaceholder: null,
    ariaPosInSet: number,
    ariaPressed: booleanish,
    ariaReadOnly: booleanish,
    ariaRelevant: null,
    ariaRequired: booleanish,
    ariaRoleDescription: spaceSeparated,
    ariaRowCount: number,
    ariaRowIndex: number,
    ariaRowSpan: number,
    ariaSelected: booleanish,
    ariaSetSize: number,
    ariaSort: null,
    ariaValueMax: number,
    ariaValueMin: number,
    ariaValueNow: number,
    ariaValueText: null,
    role: null
  },
  transform(_, property) {
    return property === "role" ? property : "aria-" + property.slice(4).toLowerCase();
  }
});

// node_modules/property-information/lib/util/case-sensitive-transform.js
function caseSensitiveTransform(attributes, attribute) {
  return attribute in attributes ? attributes[attribute] : attribute;
}

// node_modules/property-information/lib/util/case-insensitive-transform.js
function caseInsensitiveTransform(attributes, property) {
  return caseSensitiveTransform(attributes, property.toLowerCase());
}

// node_modules/property-information/lib/html.js
var html = create2({
  attributes: {
    acceptcharset: "accept-charset",
    classname: "class",
    htmlfor: "for",
    httpequiv: "http-equiv"
  },
  mustUseProperty: ["checked", "multiple", "muted", "selected"],
  properties: {
    abbr: null,
    accept: commaSeparated,
    acceptCharset: spaceSeparated,
    accessKey: spaceSeparated,
    action: null,
    allow: null,
    allowFullScreen: boolean,
    allowPaymentRequest: boolean,
    allowUserMedia: boolean,
    alpha: boolean,
    alt: null,
    as: null,
    async: boolean,
    autoCapitalize: null,
    autoComplete: spaceSeparated,
    autoFocus: boolean,
    autoPlay: boolean,
    blocking: spaceSeparated,
    capture: null,
    charSet: null,
    checked: boolean,
    cite: null,
    className: spaceSeparated,
    closedBy: null,
    colorSpace: null,
    cols: number,
    colSpan: number,
    command: null,
    commandFor: null,
    content: null,
    contentEditable: booleanish,
    controls: boolean,
    controlsList: spaceSeparated,
    coords: number | commaSeparated,
    crossOrigin: null,
    data: null,
    dateTime: null,
    decoding: null,
    default: boolean,
    defer: boolean,
    dir: null,
    dirName: null,
    disabled: boolean,
    download: overloadedBoolean,
    draggable: booleanish,
    encType: null,
    enterKeyHint: null,
    fetchPriority: null,
    form: null,
    formAction: null,
    formEncType: null,
    formMethod: null,
    formNoValidate: boolean,
    formTarget: null,
    headers: spaceSeparated,
    height: number,
    hidden: overloadedBoolean,
    high: number,
    href: null,
    hrefLang: null,
    htmlFor: spaceSeparated,
    httpEquiv: spaceSeparated,
    id: null,
    imageSizes: null,
    imageSrcSet: null,
    inert: boolean,
    inputMode: null,
    integrity: null,
    is: null,
    isMap: boolean,
    itemId: null,
    itemProp: spaceSeparated,
    itemRef: spaceSeparated,
    itemScope: boolean,
    itemType: spaceSeparated,
    kind: null,
    label: null,
    lang: null,
    language: null,
    list: null,
    loading: null,
    loop: boolean,
    low: number,
    manifest: null,
    max: null,
    maxLength: number,
    media: null,
    method: null,
    min: null,
    minLength: number,
    multiple: boolean,
    muted: boolean,
    name: null,
    nonce: null,
    noModule: boolean,
    noValidate: boolean,
    onAbort: null,
    onAfterPrint: null,
    onAuxClick: null,
    onBeforeMatch: null,
    onBeforePrint: null,
    onBeforeToggle: null,
    onBeforeUnload: null,
    onBlur: null,
    onCancel: null,
    onCanPlay: null,
    onCanPlayThrough: null,
    onChange: null,
    onClick: null,
    onClose: null,
    onContextLost: null,
    onContextMenu: null,
    onContextRestored: null,
    onCopy: null,
    onCueChange: null,
    onCut: null,
    onDblClick: null,
    onDrag: null,
    onDragEnd: null,
    onDragEnter: null,
    onDragExit: null,
    onDragLeave: null,
    onDragOver: null,
    onDragStart: null,
    onDrop: null,
    onDurationChange: null,
    onEmptied: null,
    onEnded: null,
    onError: null,
    onFocus: null,
    onFormData: null,
    onHashChange: null,
    onInput: null,
    onInvalid: null,
    onKeyDown: null,
    onKeyPress: null,
    onKeyUp: null,
    onLanguageChange: null,
    onLoad: null,
    onLoadedData: null,
    onLoadedMetadata: null,
    onLoadEnd: null,
    onLoadStart: null,
    onMessage: null,
    onMessageError: null,
    onMouseDown: null,
    onMouseEnter: null,
    onMouseLeave: null,
    onMouseMove: null,
    onMouseOut: null,
    onMouseOver: null,
    onMouseUp: null,
    onOffline: null,
    onOnline: null,
    onPageHide: null,
    onPageShow: null,
    onPaste: null,
    onPause: null,
    onPlay: null,
    onPlaying: null,
    onPopState: null,
    onProgress: null,
    onRateChange: null,
    onRejectionHandled: null,
    onReset: null,
    onResize: null,
    onScroll: null,
    onScrollEnd: null,
    onSecurityPolicyViolation: null,
    onSeeked: null,
    onSeeking: null,
    onSelect: null,
    onSlotChange: null,
    onStalled: null,
    onStorage: null,
    onSubmit: null,
    onSuspend: null,
    onTimeUpdate: null,
    onToggle: null,
    onUnhandledRejection: null,
    onUnload: null,
    onVolumeChange: null,
    onWaiting: null,
    onWheel: null,
    open: boolean,
    optimum: number,
    pattern: null,
    ping: spaceSeparated,
    placeholder: null,
    playsInline: boolean,
    popover: null,
    popoverTarget: null,
    popoverTargetAction: null,
    poster: null,
    preload: null,
    readOnly: boolean,
    referrerPolicy: null,
    rel: spaceSeparated,
    required: boolean,
    reversed: boolean,
    rows: number,
    rowSpan: number,
    sandbox: spaceSeparated,
    scope: null,
    scoped: boolean,
    seamless: boolean,
    selected: boolean,
    shadowRootClonable: boolean,
    shadowRootCustomElementRegistry: boolean,
    shadowRootDelegatesFocus: boolean,
    shadowRootMode: null,
    shadowRootSerializable: boolean,
    shape: null,
    size: number,
    sizes: null,
    slot: null,
    span: number,
    spellCheck: booleanish,
    src: null,
    srcDoc: null,
    srcLang: null,
    srcSet: null,
    start: number,
    step: null,
    style: null,
    tabIndex: number,
    target: null,
    title: null,
    translate: null,
    type: null,
    typeMustMatch: boolean,
    useMap: null,
    value: booleanish,
    width: number,
    wrap: null,
    writingSuggestions: null,
    align: null,
    aLink: null,
    archive: spaceSeparated,
    axis: null,
    background: null,
    bgColor: null,
    border: number,
    borderColor: null,
    bottomMargin: number,
    cellPadding: null,
    cellSpacing: null,
    char: null,
    charOff: null,
    classId: null,
    clear: null,
    code: null,
    codeBase: null,
    codeType: null,
    color: null,
    compact: boolean,
    declare: boolean,
    event: null,
    face: null,
    frame: null,
    frameBorder: null,
    hSpace: number,
    leftMargin: number,
    link: null,
    longDesc: null,
    lowSrc: null,
    marginHeight: number,
    marginWidth: number,
    noResize: boolean,
    noHref: boolean,
    noShade: boolean,
    noWrap: boolean,
    object: null,
    profile: null,
    prompt: null,
    rev: null,
    rightMargin: number,
    rules: null,
    scheme: null,
    scrolling: booleanish,
    standby: null,
    summary: null,
    text: null,
    topMargin: number,
    valueType: null,
    version: null,
    vAlign: null,
    vLink: null,
    vSpace: number,
    allowTransparency: null,
    autoCorrect: null,
    autoSave: null,
    credentialless: boolean,
    disablePictureInPicture: boolean,
    disableRemotePlayback: boolean,
    exportParts: commaSeparated,
    part: spaceSeparated,
    prefix: null,
    property: null,
    results: number,
    security: null,
    unselectable: null
  },
  space: "html",
  transform: caseInsensitiveTransform
});

// node_modules/property-information/lib/svg.js
var svg = create2({
  attributes: {
    accentHeight: "accent-height",
    alignmentBaseline: "alignment-baseline",
    arabicForm: "arabic-form",
    baselineShift: "baseline-shift",
    capHeight: "cap-height",
    className: "class",
    clipPath: "clip-path",
    clipRule: "clip-rule",
    colorInterpolation: "color-interpolation",
    colorInterpolationFilters: "color-interpolation-filters",
    colorProfile: "color-profile",
    colorRendering: "color-rendering",
    crossOrigin: "crossorigin",
    dataType: "datatype",
    dominantBaseline: "dominant-baseline",
    enableBackground: "enable-background",
    fillOpacity: "fill-opacity",
    fillRule: "fill-rule",
    floodColor: "flood-color",
    floodOpacity: "flood-opacity",
    fontFamily: "font-family",
    fontSize: "font-size",
    fontSizeAdjust: "font-size-adjust",
    fontStretch: "font-stretch",
    fontStyle: "font-style",
    fontVariant: "font-variant",
    fontWeight: "font-weight",
    glyphName: "glyph-name",
    glyphOrientationHorizontal: "glyph-orientation-horizontal",
    glyphOrientationVertical: "glyph-orientation-vertical",
    hrefLang: "hreflang",
    horizAdvX: "horiz-adv-x",
    horizOriginX: "horiz-origin-x",
    horizOriginY: "horiz-origin-y",
    imageRendering: "image-rendering",
    letterSpacing: "letter-spacing",
    lightingColor: "lighting-color",
    markerEnd: "marker-end",
    markerMid: "marker-mid",
    markerStart: "marker-start",
    maskType: "mask-type",
    navDown: "nav-down",
    navDownLeft: "nav-down-left",
    navDownRight: "nav-down-right",
    navLeft: "nav-left",
    navNext: "nav-next",
    navPrev: "nav-prev",
    navRight: "nav-right",
    navUp: "nav-up",
    navUpLeft: "nav-up-left",
    navUpRight: "nav-up-right",
    onAbort: "onabort",
    onActivate: "onactivate",
    onAfterPrint: "onafterprint",
    onBeforePrint: "onbeforeprint",
    onBegin: "onbegin",
    onCancel: "oncancel",
    onCanPlay: "oncanplay",
    onCanPlayThrough: "oncanplaythrough",
    onChange: "onchange",
    onClick: "onclick",
    onClose: "onclose",
    onCopy: "oncopy",
    onCueChange: "oncuechange",
    onCut: "oncut",
    onDblClick: "ondblclick",
    onDrag: "ondrag",
    onDragEnd: "ondragend",
    onDragEnter: "ondragenter",
    onDragExit: "ondragexit",
    onDragLeave: "ondragleave",
    onDragOver: "ondragover",
    onDragStart: "ondragstart",
    onDrop: "ondrop",
    onDurationChange: "ondurationchange",
    onEmptied: "onemptied",
    onEnd: "onend",
    onEnded: "onended",
    onError: "onerror",
    onFocus: "onfocus",
    onFocusIn: "onfocusin",
    onFocusOut: "onfocusout",
    onHashChange: "onhashchange",
    onInput: "oninput",
    onInvalid: "oninvalid",
    onKeyDown: "onkeydown",
    onKeyPress: "onkeypress",
    onKeyUp: "onkeyup",
    onLoad: "onload",
    onLoadedData: "onloadeddata",
    onLoadedMetadata: "onloadedmetadata",
    onLoadStart: "onloadstart",
    onMessage: "onmessage",
    onMouseDown: "onmousedown",
    onMouseEnter: "onmouseenter",
    onMouseLeave: "onmouseleave",
    onMouseMove: "onmousemove",
    onMouseOut: "onmouseout",
    onMouseOver: "onmouseover",
    onMouseUp: "onmouseup",
    onMouseWheel: "onmousewheel",
    onOffline: "onoffline",
    onOnline: "ononline",
    onPageHide: "onpagehide",
    onPageShow: "onpageshow",
    onPaste: "onpaste",
    onPause: "onpause",
    onPlay: "onplay",
    onPlaying: "onplaying",
    onPopState: "onpopstate",
    onProgress: "onprogress",
    onRateChange: "onratechange",
    onRepeat: "onrepeat",
    onReset: "onreset",
    onResize: "onresize",
    onScroll: "onscroll",
    onSeeked: "onseeked",
    onSeeking: "onseeking",
    onSelect: "onselect",
    onShow: "onshow",
    onStalled: "onstalled",
    onStorage: "onstorage",
    onSubmit: "onsubmit",
    onSuspend: "onsuspend",
    onTimeUpdate: "ontimeupdate",
    onToggle: "ontoggle",
    onUnload: "onunload",
    onVolumeChange: "onvolumechange",
    onWaiting: "onwaiting",
    onZoom: "onzoom",
    overlinePosition: "overline-position",
    overlineThickness: "overline-thickness",
    paintOrder: "paint-order",
    panose1: "panose-1",
    pointerEvents: "pointer-events",
    referrerPolicy: "referrerpolicy",
    renderingIntent: "rendering-intent",
    shapeRendering: "shape-rendering",
    stopColor: "stop-color",
    stopOpacity: "stop-opacity",
    strikethroughPosition: "strikethrough-position",
    strikethroughThickness: "strikethrough-thickness",
    strokeDashArray: "stroke-dasharray",
    strokeDashOffset: "stroke-dashoffset",
    strokeLineCap: "stroke-linecap",
    strokeLineJoin: "stroke-linejoin",
    strokeMiterLimit: "stroke-miterlimit",
    strokeOpacity: "stroke-opacity",
    strokeWidth: "stroke-width",
    tabIndex: "tabindex",
    textAnchor: "text-anchor",
    textDecoration: "text-decoration",
    textRendering: "text-rendering",
    transformOrigin: "transform-origin",
    typeOf: "typeof",
    underlinePosition: "underline-position",
    underlineThickness: "underline-thickness",
    unicodeBidi: "unicode-bidi",
    unicodeRange: "unicode-range",
    unitsPerEm: "units-per-em",
    vAlphabetic: "v-alphabetic",
    vHanging: "v-hanging",
    vIdeographic: "v-ideographic",
    vMathematical: "v-mathematical",
    vectorEffect: "vector-effect",
    vertAdvY: "vert-adv-y",
    vertOriginX: "vert-origin-x",
    vertOriginY: "vert-origin-y",
    wordSpacing: "word-spacing",
    writingMode: "writing-mode",
    xHeight: "x-height",
    playbackOrder: "playbackorder",
    timelineBegin: "timelinebegin"
  },
  properties: {
    about: commaOrSpaceSeparated,
    accentHeight: number,
    accumulate: null,
    additive: null,
    alignmentBaseline: null,
    alphabetic: number,
    amplitude: number,
    arabicForm: null,
    ascent: number,
    attributeName: null,
    attributeType: null,
    azimuth: number,
    bandwidth: null,
    baselineShift: null,
    baseFrequency: null,
    baseProfile: null,
    bbox: null,
    begin: null,
    bias: number,
    by: null,
    calcMode: null,
    capHeight: number,
    className: spaceSeparated,
    clip: null,
    clipPath: null,
    clipPathUnits: null,
    clipRule: null,
    color: null,
    colorInterpolation: null,
    colorInterpolationFilters: null,
    colorProfile: null,
    colorRendering: null,
    content: null,
    contentScriptType: null,
    contentStyleType: null,
    crossOrigin: null,
    cursor: null,
    cx: null,
    cy: null,
    d: null,
    dataType: null,
    defaultAction: null,
    descent: number,
    diffuseConstant: number,
    direction: null,
    display: null,
    dur: null,
    divisor: number,
    dominantBaseline: null,
    download: boolean,
    dx: null,
    dy: null,
    edgeMode: null,
    editable: null,
    elevation: number,
    enableBackground: null,
    end: null,
    event: null,
    exponent: number,
    externalResourcesRequired: null,
    fill: null,
    fillOpacity: number,
    fillRule: null,
    filter: null,
    filterRes: null,
    filterUnits: null,
    floodColor: null,
    floodOpacity: null,
    focusable: null,
    focusHighlight: null,
    fontFamily: null,
    fontSize: null,
    fontSizeAdjust: null,
    fontStretch: null,
    fontStyle: null,
    fontVariant: null,
    fontWeight: null,
    format: null,
    fr: null,
    from: null,
    fx: null,
    fy: null,
    g1: commaSeparated,
    g2: commaSeparated,
    glyphName: commaSeparated,
    glyphOrientationHorizontal: null,
    glyphOrientationVertical: null,
    glyphRef: null,
    gradientTransform: null,
    gradientUnits: null,
    handler: null,
    hanging: number,
    hatchContentUnits: null,
    hatchUnits: null,
    height: null,
    href: null,
    hrefLang: null,
    horizAdvX: number,
    horizOriginX: number,
    horizOriginY: number,
    id: null,
    ideographic: number,
    imageRendering: null,
    initialVisibility: null,
    in: null,
    in2: null,
    intercept: number,
    k: number,
    k1: number,
    k2: number,
    k3: number,
    k4: number,
    kernelMatrix: commaOrSpaceSeparated,
    kernelUnitLength: null,
    keyPoints: null,
    keySplines: null,
    keyTimes: null,
    kerning: null,
    lang: null,
    lengthAdjust: null,
    letterSpacing: null,
    lightingColor: null,
    limitingConeAngle: number,
    local: null,
    markerEnd: null,
    markerMid: null,
    markerStart: null,
    markerHeight: null,
    markerUnits: null,
    markerWidth: null,
    mask: null,
    maskContentUnits: null,
    maskType: null,
    maskUnits: null,
    mathematical: null,
    max: null,
    media: null,
    mediaCharacterEncoding: null,
    mediaContentEncodings: null,
    mediaSize: number,
    mediaTime: null,
    method: null,
    min: null,
    mode: null,
    name: null,
    navDown: null,
    navDownLeft: null,
    navDownRight: null,
    navLeft: null,
    navNext: null,
    navPrev: null,
    navRight: null,
    navUp: null,
    navUpLeft: null,
    navUpRight: null,
    numOctaves: null,
    observer: null,
    offset: null,
    onAbort: null,
    onActivate: null,
    onAfterPrint: null,
    onBeforePrint: null,
    onBegin: null,
    onCancel: null,
    onCanPlay: null,
    onCanPlayThrough: null,
    onChange: null,
    onClick: null,
    onClose: null,
    onCopy: null,
    onCueChange: null,
    onCut: null,
    onDblClick: null,
    onDrag: null,
    onDragEnd: null,
    onDragEnter: null,
    onDragExit: null,
    onDragLeave: null,
    onDragOver: null,
    onDragStart: null,
    onDrop: null,
    onDurationChange: null,
    onEmptied: null,
    onEnd: null,
    onEnded: null,
    onError: null,
    onFocus: null,
    onFocusIn: null,
    onFocusOut: null,
    onHashChange: null,
    onInput: null,
    onInvalid: null,
    onKeyDown: null,
    onKeyPress: null,
    onKeyUp: null,
    onLoad: null,
    onLoadedData: null,
    onLoadedMetadata: null,
    onLoadStart: null,
    onMessage: null,
    onMouseDown: null,
    onMouseEnter: null,
    onMouseLeave: null,
    onMouseMove: null,
    onMouseOut: null,
    onMouseOver: null,
    onMouseUp: null,
    onMouseWheel: null,
    onOffline: null,
    onOnline: null,
    onPageHide: null,
    onPageShow: null,
    onPaste: null,
    onPause: null,
    onPlay: null,
    onPlaying: null,
    onPopState: null,
    onProgress: null,
    onRateChange: null,
    onRepeat: null,
    onReset: null,
    onResize: null,
    onScroll: null,
    onSeeked: null,
    onSeeking: null,
    onSelect: null,
    onShow: null,
    onStalled: null,
    onStorage: null,
    onSubmit: null,
    onSuspend: null,
    onTimeUpdate: null,
    onToggle: null,
    onUnload: null,
    onVolumeChange: null,
    onWaiting: null,
    onZoom: null,
    opacity: null,
    operator: null,
    order: null,
    orient: null,
    orientation: null,
    origin: null,
    overflow: null,
    overlay: null,
    overlinePosition: number,
    overlineThickness: number,
    paintOrder: null,
    panose1: null,
    path: null,
    pathLength: number,
    patternContentUnits: null,
    patternTransform: null,
    patternUnits: null,
    phase: null,
    ping: spaceSeparated,
    pitch: null,
    playbackOrder: null,
    pointerEvents: null,
    points: null,
    pointsAtX: number,
    pointsAtY: number,
    pointsAtZ: number,
    preserveAlpha: null,
    preserveAspectRatio: null,
    primitiveUnits: null,
    propagate: null,
    property: commaOrSpaceSeparated,
    r: null,
    radius: null,
    referrerPolicy: null,
    refX: null,
    refY: null,
    rel: commaOrSpaceSeparated,
    rev: commaOrSpaceSeparated,
    renderingIntent: null,
    repeatCount: null,
    repeatDur: null,
    requiredExtensions: commaOrSpaceSeparated,
    requiredFeatures: commaOrSpaceSeparated,
    requiredFonts: commaOrSpaceSeparated,
    requiredFormats: commaOrSpaceSeparated,
    resource: null,
    restart: null,
    result: null,
    rotate: null,
    rx: null,
    ry: null,
    scale: null,
    seed: null,
    shapeRendering: null,
    side: null,
    slope: null,
    snapshotTime: null,
    specularConstant: number,
    specularExponent: number,
    spreadMethod: null,
    spacing: null,
    startOffset: null,
    stdDeviation: null,
    stemh: null,
    stemv: null,
    stitchTiles: null,
    stopColor: null,
    stopOpacity: null,
    strikethroughPosition: number,
    strikethroughThickness: number,
    string: null,
    stroke: null,
    strokeDashArray: commaOrSpaceSeparated,
    strokeDashOffset: null,
    strokeLineCap: null,
    strokeLineJoin: null,
    strokeMiterLimit: number,
    strokeOpacity: number,
    strokeWidth: null,
    style: null,
    surfaceScale: number,
    syncBehavior: null,
    syncBehaviorDefault: null,
    syncMaster: null,
    syncTolerance: null,
    syncToleranceDefault: null,
    systemLanguage: commaOrSpaceSeparated,
    tabIndex: number,
    tableValues: null,
    target: null,
    targetX: number,
    targetY: number,
    textAnchor: null,
    textDecoration: null,
    textRendering: null,
    textLength: null,
    timelineBegin: null,
    title: null,
    transformBehavior: null,
    type: null,
    typeOf: commaOrSpaceSeparated,
    to: null,
    transform: null,
    transformOrigin: null,
    u1: null,
    u2: null,
    underlinePosition: number,
    underlineThickness: number,
    unicode: null,
    unicodeBidi: null,
    unicodeRange: null,
    unitsPerEm: number,
    values: null,
    vAlphabetic: number,
    vMathematical: number,
    vectorEffect: null,
    vHanging: number,
    vIdeographic: number,
    version: null,
    vertAdvY: number,
    vertOriginX: number,
    vertOriginY: number,
    viewBox: null,
    viewTarget: null,
    visibility: null,
    width: null,
    widths: null,
    wordSpacing: null,
    writingMode: null,
    x: null,
    x1: null,
    x2: null,
    xChannelSelector: null,
    xHeight: number,
    y: null,
    y1: null,
    y2: null,
    yChannelSelector: null,
    z: null,
    zoomAndPan: null
  },
  space: "svg",
  transform: caseSensitiveTransform
});

// node_modules/property-information/lib/xlink.js
var xlink = create2({
  properties: {
    xLinkActuate: null,
    xLinkArcRole: null,
    xLinkHref: null,
    xLinkRole: null,
    xLinkShow: null,
    xLinkTitle: null,
    xLinkType: null
  },
  space: "xlink",
  transform(_, property) {
    return "xlink:" + property.slice(5).toLowerCase();
  }
});

// node_modules/property-information/lib/xmlns.js
var xmlns = create2({
  attributes: { xmlnsxlink: "xmlns:xlink" },
  properties: { xmlnsXLink: null, xmlns: null },
  space: "xmlns",
  transform: caseInsensitiveTransform
});

// node_modules/property-information/lib/xml.js
var xml = create2({
  properties: { xmlBase: null, xmlLang: null, xmlSpace: null },
  space: "xml",
  transform(_, property) {
    return "xml:" + property.slice(3).toLowerCase();
  }
});

// node_modules/property-information/lib/find.js
var cap = /[A-Z]/g;
var dash = /-[a-z]/g;
var valid = /^data[-\w.:]+$/i;
function find(schema, value) {
  const normal = normalize4(value);
  let property = value;
  let Type = Info;
  if (normal in schema.normal) {
    return schema.property[schema.normal[normal]];
  }
  if (normal.length > 4 && normal.slice(0, 4) === "data" && valid.test(value)) {
    if (value.charAt(4) === "-") {
      const rest = value.slice(5).replace(dash, camelcase);
      property = "data" + rest.charAt(0).toUpperCase() + rest.slice(1);
    } else {
      const rest = value.slice(4);
      if (!dash.test(rest)) {
        let dashes = rest.replace(cap, kebab);
        if (dashes.charAt(0) !== "-") {
          dashes = "-" + dashes;
        }
        value = "data" + dashes;
      }
    }
    Type = DefinedInfo;
  }
  return new Type(property, value);
}
function kebab($0) {
  return "-" + $0.toLowerCase();
}
function camelcase($0) {
  return $0.charAt(1).toUpperCase();
}
// node_modules/property-information/index.js
var html2 = merge4([aria2, html, xlink, xmlns, xml], "html");
var svg2 = merge4([aria2, svg, xlink, xmlns, xml], "svg");

// node_modules/zwitch/index.js
var own2 = {}.hasOwnProperty;
function zwitch(key, options) {
  const settings = options || {};
  function one(value, ...parameters) {
    let fn = one.invalid;
    const handlers = one.handlers;
    if (value && own2.call(value, key)) {
      const id = String(value[key]);
      fn = own2.call(handlers, id) ? handlers[id] : one.unknown;
    }
    if (fn) {
      return fn.call(this, value, ...parameters);
    }
  }
  one.handlers = settings.handlers || {};
  one.invalid = settings.invalid;
  one.unknown = settings.unknown;
  return one;
}

// node_modules/stringify-entities/lib/core.js
var defaultSubsetRegex = /["&'<>`]/g;
var surrogatePairsRegex = /[\uD800-\uDBFF][\uDC00-\uDFFF]/g;
var controlCharactersRegex = /[\x01-\t\v\f\x0E-\x1F\x7F\x81\x8D\x8F\x90\x9D\xA0-\uFFFF]/g;
var regexEscapeRegex = /[|\\{}()[\]^$+*?.]/g;
var subsetToRegexCache = new WeakMap;
function core(value, options) {
  value = value.replace(options.subset ? charactersToExpressionCached(options.subset) : defaultSubsetRegex, basic);
  if (options.subset || options.escapeOnly) {
    return value;
  }
  return value.replace(surrogatePairsRegex, surrogate).replace(controlCharactersRegex, basic);
  function surrogate(pair, index, all) {
    return options.format((pair.charCodeAt(0) - 55296) * 1024 + pair.charCodeAt(1) - 56320 + 65536, all.charCodeAt(index + 2), options);
  }
  function basic(character, index, all) {
    return options.format(character.charCodeAt(0), all.charCodeAt(index + 1), options);
  }
}
function charactersToExpressionCached(subset) {
  let cached = subsetToRegexCache.get(subset);
  if (!cached) {
    cached = charactersToExpression(subset);
    subsetToRegexCache.set(subset, cached);
  }
  return cached;
}
function charactersToExpression(subset) {
  const groups = [];
  let index = -1;
  while (++index < subset.length) {
    groups.push(subset[index].replace(regexEscapeRegex, "\\$&"));
  }
  return new RegExp("(?:" + groups.join("|") + ")", "g");
}

// node_modules/stringify-entities/lib/util/to-hexadecimal.js
var hexadecimalRegex = /[\dA-Fa-f]/;
function toHexadecimal(code, next, omit) {
  const value = "&#x" + code.toString(16).toUpperCase();
  return omit && next && !hexadecimalRegex.test(String.fromCharCode(next)) ? value : value + ";";
}

// node_modules/stringify-entities/lib/util/to-decimal.js
var decimalRegex = /\d/;
function toDecimal(code, next, omit) {
  const value = "&#" + String(code);
  return omit && next && !decimalRegex.test(String.fromCharCode(next)) ? value : value + ";";
}

// node_modules/character-entities-legacy/index.js
var characterEntitiesLegacy = [
  "AElig",
  "AMP",
  "Aacute",
  "Acirc",
  "Agrave",
  "Aring",
  "Atilde",
  "Auml",
  "COPY",
  "Ccedil",
  "ETH",
  "Eacute",
  "Ecirc",
  "Egrave",
  "Euml",
  "GT",
  "Iacute",
  "Icirc",
  "Igrave",
  "Iuml",
  "LT",
  "Ntilde",
  "Oacute",
  "Ocirc",
  "Ograve",
  "Oslash",
  "Otilde",
  "Ouml",
  "QUOT",
  "REG",
  "THORN",
  "Uacute",
  "Ucirc",
  "Ugrave",
  "Uuml",
  "Yacute",
  "aacute",
  "acirc",
  "acute",
  "aelig",
  "agrave",
  "amp",
  "aring",
  "atilde",
  "auml",
  "brvbar",
  "ccedil",
  "cedil",
  "cent",
  "copy",
  "curren",
  "deg",
  "divide",
  "eacute",
  "ecirc",
  "egrave",
  "eth",
  "euml",
  "frac12",
  "frac14",
  "frac34",
  "gt",
  "iacute",
  "icirc",
  "iexcl",
  "igrave",
  "iquest",
  "iuml",
  "laquo",
  "lt",
  "macr",
  "micro",
  "middot",
  "nbsp",
  "not",
  "ntilde",
  "oacute",
  "ocirc",
  "ograve",
  "ordf",
  "ordm",
  "oslash",
  "otilde",
  "ouml",
  "para",
  "plusmn",
  "pound",
  "quot",
  "raquo",
  "reg",
  "sect",
  "shy",
  "sup1",
  "sup2",
  "sup3",
  "szlig",
  "thorn",
  "times",
  "uacute",
  "ucirc",
  "ugrave",
  "uml",
  "uuml",
  "yacute",
  "yen",
  "yuml"
];

// node_modules/character-entities-html4/index.js
var characterEntitiesHtml4 = {
  nbsp: " ",
  iexcl: "¡",
  cent: "¢",
  pound: "£",
  curren: "¤",
  yen: "¥",
  brvbar: "¦",
  sect: "§",
  uml: "¨",
  copy: "©",
  ordf: "ª",
  laquo: "«",
  not: "¬",
  shy: "­",
  reg: "®",
  macr: "¯",
  deg: "°",
  plusmn: "±",
  sup2: "²",
  sup3: "³",
  acute: "´",
  micro: "µ",
  para: "¶",
  middot: "·",
  cedil: "¸",
  sup1: "¹",
  ordm: "º",
  raquo: "»",
  frac14: "¼",
  frac12: "½",
  frac34: "¾",
  iquest: "¿",
  Agrave: "À",
  Aacute: "Á",
  Acirc: "Â",
  Atilde: "Ã",
  Auml: "Ä",
  Aring: "Å",
  AElig: "Æ",
  Ccedil: "Ç",
  Egrave: "È",
  Eacute: "É",
  Ecirc: "Ê",
  Euml: "Ë",
  Igrave: "Ì",
  Iacute: "Í",
  Icirc: "Î",
  Iuml: "Ï",
  ETH: "Ð",
  Ntilde: "Ñ",
  Ograve: "Ò",
  Oacute: "Ó",
  Ocirc: "Ô",
  Otilde: "Õ",
  Ouml: "Ö",
  times: "×",
  Oslash: "Ø",
  Ugrave: "Ù",
  Uacute: "Ú",
  Ucirc: "Û",
  Uuml: "Ü",
  Yacute: "Ý",
  THORN: "Þ",
  szlig: "ß",
  agrave: "à",
  aacute: "á",
  acirc: "â",
  atilde: "ã",
  auml: "ä",
  aring: "å",
  aelig: "æ",
  ccedil: "ç",
  egrave: "è",
  eacute: "é",
  ecirc: "ê",
  euml: "ë",
  igrave: "ì",
  iacute: "í",
  icirc: "î",
  iuml: "ï",
  eth: "ð",
  ntilde: "ñ",
  ograve: "ò",
  oacute: "ó",
  ocirc: "ô",
  otilde: "õ",
  ouml: "ö",
  divide: "÷",
  oslash: "ø",
  ugrave: "ù",
  uacute: "ú",
  ucirc: "û",
  uuml: "ü",
  yacute: "ý",
  thorn: "þ",
  yuml: "ÿ",
  fnof: "ƒ",
  Alpha: "Α",
  Beta: "Β",
  Gamma: "Γ",
  Delta: "Δ",
  Epsilon: "Ε",
  Zeta: "Ζ",
  Eta: "Η",
  Theta: "Θ",
  Iota: "Ι",
  Kappa: "Κ",
  Lambda: "Λ",
  Mu: "Μ",
  Nu: "Ν",
  Xi: "Ξ",
  Omicron: "Ο",
  Pi: "Π",
  Rho: "Ρ",
  Sigma: "Σ",
  Tau: "Τ",
  Upsilon: "Υ",
  Phi: "Φ",
  Chi: "Χ",
  Psi: "Ψ",
  Omega: "Ω",
  alpha: "α",
  beta: "β",
  gamma: "γ",
  delta: "δ",
  epsilon: "ε",
  zeta: "ζ",
  eta: "η",
  theta: "θ",
  iota: "ι",
  kappa: "κ",
  lambda: "λ",
  mu: "μ",
  nu: "ν",
  xi: "ξ",
  omicron: "ο",
  pi: "π",
  rho: "ρ",
  sigmaf: "ς",
  sigma: "σ",
  tau: "τ",
  upsilon: "υ",
  phi: "φ",
  chi: "χ",
  psi: "ψ",
  omega: "ω",
  thetasym: "ϑ",
  upsih: "ϒ",
  piv: "ϖ",
  bull: "•",
  hellip: "…",
  prime: "′",
  Prime: "″",
  oline: "‾",
  frasl: "⁄",
  weierp: "℘",
  image: "ℑ",
  real: "ℜ",
  trade: "™",
  alefsym: "ℵ",
  larr: "←",
  uarr: "↑",
  rarr: "→",
  darr: "↓",
  harr: "↔",
  crarr: "↵",
  lArr: "⇐",
  uArr: "⇑",
  rArr: "⇒",
  dArr: "⇓",
  hArr: "⇔",
  forall: "∀",
  part: "∂",
  exist: "∃",
  empty: "∅",
  nabla: "∇",
  isin: "∈",
  notin: "∉",
  ni: "∋",
  prod: "∏",
  sum: "∑",
  minus: "−",
  lowast: "∗",
  radic: "√",
  prop: "∝",
  infin: "∞",
  ang: "∠",
  and: "∧",
  or: "∨",
  cap: "∩",
  cup: "∪",
  int: "∫",
  there4: "∴",
  sim: "∼",
  cong: "≅",
  asymp: "≈",
  ne: "≠",
  equiv: "≡",
  le: "≤",
  ge: "≥",
  sub: "⊂",
  sup: "⊃",
  nsub: "⊄",
  sube: "⊆",
  supe: "⊇",
  oplus: "⊕",
  otimes: "⊗",
  perp: "⊥",
  sdot: "⋅",
  lceil: "⌈",
  rceil: "⌉",
  lfloor: "⌊",
  rfloor: "⌋",
  lang: "〈",
  rang: "〉",
  loz: "◊",
  spades: "♠",
  clubs: "♣",
  hearts: "♥",
  diams: "♦",
  quot: '"',
  amp: "&",
  lt: "<",
  gt: ">",
  OElig: "Œ",
  oelig: "œ",
  Scaron: "Š",
  scaron: "š",
  Yuml: "Ÿ",
  circ: "ˆ",
  tilde: "˜",
  ensp: " ",
  emsp: " ",
  thinsp: " ",
  zwnj: "‌",
  zwj: "‍",
  lrm: "‎",
  rlm: "‏",
  ndash: "–",
  mdash: "—",
  lsquo: "‘",
  rsquo: "’",
  sbquo: "‚",
  ldquo: "“",
  rdquo: "”",
  bdquo: "„",
  dagger: "†",
  Dagger: "‡",
  permil: "‰",
  lsaquo: "‹",
  rsaquo: "›",
  euro: "€"
};

// node_modules/stringify-entities/lib/constant/dangerous.js
var dangerous = [
  "cent",
  "copy",
  "divide",
  "gt",
  "lt",
  "not",
  "para",
  "times"
];

// node_modules/stringify-entities/lib/util/to-named.js
var own3 = {}.hasOwnProperty;
var characters = {};
var key2;
for (key2 in characterEntitiesHtml4) {
  if (own3.call(characterEntitiesHtml4, key2)) {
    characters[characterEntitiesHtml4[key2]] = key2;
  }
}
var notAlphanumericRegex = /[^\dA-Za-z]/;
function toNamed(code, next, omit, attribute) {
  const character = String.fromCharCode(code);
  if (own3.call(characters, character)) {
    const name = characters[character];
    const value = "&" + name;
    if (omit && characterEntitiesLegacy.includes(name) && !dangerous.includes(name) && (!attribute || next && next !== 61 && notAlphanumericRegex.test(String.fromCharCode(next)))) {
      return value;
    }
    return value + ";";
  }
  return "";
}

// node_modules/stringify-entities/lib/util/format-smart.js
function formatSmart(code, next, options) {
  const omit = options.omitOptionalSemicolons && next !== 59;
  let numeric = toHexadecimal(code, next, omit);
  let named;
  if (options.useNamedReferences || options.useShortestReferences) {
    named = toNamed(code, next, omit, options.attribute);
  }
  if ((options.useShortestReferences || !named) && options.useShortestReferences) {
    const decimal = toDecimal(code, next, omit);
    if (decimal.length < numeric.length) {
      numeric = decimal;
    }
  }
  return named && (!options.useShortestReferences || named.length < numeric.length) ? named : numeric;
}

// node_modules/stringify-entities/lib/index.js
function stringifyEntities(value, options) {
  return core(value, Object.assign({ format: formatSmart }, options));
}
// node_modules/hast-util-to-html/lib/handle/comment.js
var htmlCommentRegex = /^>|^->|<!--|-->|--!>|<!-$/g;
var bogusCommentEntitySubset = [">"];
var commentEntitySubset = ["<", ">"];
function comment2(node, _1, _2, state) {
  return state.settings.bogusComments ? "<?" + stringifyEntities(node.value, Object.assign({}, state.settings.characterReferences, {
    subset: bogusCommentEntitySubset
  })) + ">" : "<!--" + node.value.replace(htmlCommentRegex, encode) + "-->";
  function encode($0) {
    return stringifyEntities($0, Object.assign({}, state.settings.characterReferences, {
      subset: commentEntitySubset
    }));
  }
}

// node_modules/hast-util-to-html/lib/handle/doctype.js
function doctype2(_1, _2, _3, state) {
  return "<!" + (state.settings.upperDoctype ? "DOCTYPE" : "doctype") + (state.settings.tightDoctype ? "" : " ") + "html>";
}

// node_modules/ccount/index.js
function ccount(value, character) {
  const source = String(value);
  if (typeof character !== "string") {
    throw new TypeError("Expected character");
  }
  let count = 0;
  let index = source.indexOf(character);
  while (index !== -1) {
    count++;
    index = source.indexOf(character, index + character.length);
  }
  return count;
}

// node_modules/comma-separated-tokens/index.js
function stringify(values, options) {
  const settings = options || {};
  const input = values[values.length - 1] === "" ? [...values, ""] : values;
  return input.join((settings.padRight ? " " : "") + "," + (settings.padLeft === false ? "" : " ")).trim();
}

// node_modules/space-separated-tokens/index.js
function stringify2(values) {
  return values.join(" ").trim();
}

// node_modules/hast-util-whitespace/lib/index.js
var re = /[ \t\n\f\r]/g;
function whitespace(thing) {
  return typeof thing === "object" ? thing.type === "text" ? empty2(thing.value) : false : empty2(thing);
}
function empty2(value) {
  return value.replace(re, "") === "";
}
// node_modules/hast-util-to-html/lib/omission/util/siblings.js
var siblingAfter = siblings(1);
var siblingBefore = siblings(-1);
var emptyChildren = [];
function siblings(increment) {
  return sibling;
  function sibling(parent, index, includeWhitespace) {
    const siblings = parent ? parent.children : emptyChildren;
    let offset = (index || 0) + increment;
    let next = siblings[offset];
    if (!includeWhitespace) {
      while (next && whitespace(next)) {
        offset += increment;
        next = siblings[offset];
      }
    }
    return next;
  }
}

// node_modules/hast-util-to-html/lib/omission/omission.js
var own4 = {}.hasOwnProperty;
function omission(handlers) {
  return omit;
  function omit(node, index, parent) {
    return own4.call(handlers, node.tagName) && handlers[node.tagName](node, index, parent);
  }
}

// node_modules/hast-util-to-html/lib/omission/closing.js
var closing = omission({
  body,
  caption: headOrColgroupOrCaption,
  colgroup: headOrColgroupOrCaption,
  dd,
  dt,
  head: headOrColgroupOrCaption,
  html: html3,
  li,
  optgroup,
  option,
  p,
  rp: rubyElement,
  rt: rubyElement,
  tbody,
  td: cells,
  tfoot,
  th: cells,
  thead,
  tr
});
function headOrColgroupOrCaption(_, index, parent) {
  const next = siblingAfter(parent, index, true);
  return !next || next.type !== "comment" && !(next.type === "text" && whitespace(next.value.charAt(0)));
}
function html3(_, index, parent) {
  const next = siblingAfter(parent, index);
  return !next || next.type !== "comment";
}
function body(_, index, parent) {
  const next = siblingAfter(parent, index);
  return !next || next.type !== "comment";
}
function p(_, index, parent) {
  const next = siblingAfter(parent, index);
  return next ? next.type === "element" && (next.tagName === "address" || next.tagName === "article" || next.tagName === "aside" || next.tagName === "blockquote" || next.tagName === "details" || next.tagName === "div" || next.tagName === "dl" || next.tagName === "fieldset" || next.tagName === "figcaption" || next.tagName === "figure" || next.tagName === "footer" || next.tagName === "form" || next.tagName === "h1" || next.tagName === "h2" || next.tagName === "h3" || next.tagName === "h4" || next.tagName === "h5" || next.tagName === "h6" || next.tagName === "header" || next.tagName === "hgroup" || next.tagName === "hr" || next.tagName === "main" || next.tagName === "menu" || next.tagName === "nav" || next.tagName === "ol" || next.tagName === "p" || next.tagName === "pre" || next.tagName === "section" || next.tagName === "table" || next.tagName === "ul") : !parent || !(parent.type === "element" && (parent.tagName === "a" || parent.tagName === "audio" || parent.tagName === "del" || parent.tagName === "ins" || parent.tagName === "map" || parent.tagName === "noscript" || parent.tagName === "video" || parent.tagName.includes("-")));
}
function li(_, index, parent) {
  const next = siblingAfter(parent, index);
  return !next || next.type === "element" && next.tagName === "li";
}
function dt(_, index, parent) {
  const next = siblingAfter(parent, index);
  return Boolean(next && next.type === "element" && (next.tagName === "dt" || next.tagName === "dd"));
}
function dd(_, index, parent) {
  const next = siblingAfter(parent, index);
  return !next || next.type === "element" && (next.tagName === "dt" || next.tagName === "dd");
}
function rubyElement(_, index, parent) {
  const next = siblingAfter(parent, index);
  return !next || next.type === "element" && (next.tagName === "rp" || next.tagName === "rt");
}
function optgroup(_, index, parent) {
  const next = siblingAfter(parent, index);
  return !next || next.type === "element" && next.tagName === "optgroup";
}
function option(_, index, parent) {
  const next = siblingAfter(parent, index);
  return !next || next.type === "element" && (next.tagName === "option" || next.tagName === "optgroup");
}
function thead(_, index, parent) {
  const next = siblingAfter(parent, index);
  return Boolean(next && next.type === "element" && (next.tagName === "tbody" || next.tagName === "tfoot"));
}
function tbody(_, index, parent) {
  const next = siblingAfter(parent, index);
  return !next || next.type === "element" && (next.tagName === "tbody" || next.tagName === "tfoot");
}
function tfoot(_, index, parent) {
  return !siblingAfter(parent, index);
}
function tr(_, index, parent) {
  const next = siblingAfter(parent, index);
  return !next || next.type === "element" && next.tagName === "tr";
}
function cells(_, index, parent) {
  const next = siblingAfter(parent, index);
  return !next || next.type === "element" && (next.tagName === "td" || next.tagName === "th");
}

// node_modules/hast-util-to-html/lib/omission/opening.js
var opening = omission({
  body: body2,
  colgroup,
  head,
  html: html4,
  tbody: tbody2
});
function html4(node) {
  const head = siblingAfter(node, -1);
  return !head || head.type !== "comment";
}
function head(node) {
  const seen = new Set;
  for (const child of node.children) {
    if (child.type === "element" && (child.tagName === "base" || child.tagName === "title")) {
      if (seen.has(child.tagName))
        return false;
      seen.add(child.tagName);
    }
  }
  const child = node.children[0];
  return !child || child.type === "element";
}
function body2(node) {
  const head = siblingAfter(node, -1, true);
  return !head || head.type !== "comment" && !(head.type === "text" && whitespace(head.value.charAt(0))) && !(head.type === "element" && (head.tagName === "meta" || head.tagName === "link" || head.tagName === "script" || head.tagName === "style" || head.tagName === "template"));
}
function colgroup(node, index, parent) {
  const previous = siblingBefore(parent, index);
  if (parent && previous && previous.type === "element" && previous.tagName === "colgroup" && closing(previous, parent.children.indexOf(previous), parent)) {
    return false;
  }
  const head = siblingAfter(node, -1, true);
  return Boolean(head && head.type === "element" && head.tagName === "col");
}
function tbody2(node, index, parent) {
  const previous = siblingBefore(parent, index);
  if (parent && previous && previous.type === "element" && (previous.tagName === "thead" || previous.tagName === "tbody") && closing(previous, parent.children.indexOf(previous), parent)) {
    return false;
  }
  const head = siblingAfter(node, -1);
  return Boolean(head && head.type === "element" && head.tagName === "tr");
}

// node_modules/hast-util-to-html/lib/handle/element.js
var constants = {
  name: [
    [`	
\f\r &/=>`.split(""), `	
\f\r "&'/=>\``.split("")],
    [`\x00	
\f\r "&'/<=>`.split(""), `\x00	
\f\r "&'/<=>\``.split("")]
  ],
  unquoted: [
    [`	
\f\r &>`.split(""), `\x00	
\f\r "&'<=>\``.split("")],
    [`\x00	
\f\r "&'<=>\``.split(""), `\x00	
\f\r "&'<=>\``.split("")]
  ],
  single: [
    ["&'".split(""), "\"&'`".split("")],
    ["\x00&'".split(""), "\x00\"&'`".split("")]
  ],
  double: [
    ['"&'.split(""), "\"&'`".split("")],
    ['\x00"&'.split(""), "\x00\"&'`".split("")]
  ]
};
var htmlIntegrationPoints = new Set(["desc", "foreignObject", "title"]);
function element2(node, index, parent, state) {
  const { schema } = state;
  const omit = schema.space === "svg" ? false : state.settings.omitOptionalTags;
  let selfClosing = schema.space === "svg" ? state.settings.closeEmptyElements : state.settings.voids.includes(node.tagName.toLowerCase());
  const parts = [];
  if (schema.space === "html" && node.tagName === "svg") {
    state.schema = svg2;
  }
  const attributes = serializeAttributes(state, node.properties);
  if (state.schema.space === "svg" && htmlIntegrationPoints.has(node.tagName)) {
    state.schema = html2;
  }
  const content = state.all(schema.space === "html" && node.tagName === "template" ? node.content : node);
  state.schema = schema;
  if (content)
    selfClosing = false;
  if (attributes || !omit || !opening(node, index, parent)) {
    parts.push("<", node.tagName, attributes ? " " + attributes : "");
    if (selfClosing && (schema.space === "svg" || state.settings.closeSelfClosing)) {
      const last = attributes.charAt(attributes.length - 1);
      if (!state.settings.tightSelfClosing || last === "/" || last && last !== '"' && last !== "'") {
        parts.push(" ");
      }
      parts.push("/");
    }
    parts.push(">");
  }
  parts.push(content);
  if (!selfClosing && (!omit || !closing(node, index, parent))) {
    parts.push("</" + node.tagName + ">");
  }
  return parts.join("");
}
function serializeAttributes(state, properties) {
  const values = [];
  let index = -1;
  let key;
  if (properties) {
    for (key in properties) {
      if (properties[key] !== null && properties[key] !== undefined) {
        const value = serializeAttribute(state, key, properties[key]);
        if (value)
          values.push(value);
      }
    }
  }
  while (++index < values.length) {
    const last = state.settings.tightAttributes ? values[index].charAt(values[index].length - 1) : undefined;
    if (index !== values.length - 1 && last !== '"' && last !== "'") {
      values[index] += " ";
    }
  }
  return values.join("");
}
function serializeAttribute(state, key, value) {
  const info = find(state.schema, key);
  const x = state.settings.allowParseErrors && state.schema.space === "html" ? 0 : 1;
  const y = state.settings.allowDangerousCharacters ? 0 : 1;
  if (info.overloadedBoolean && (value === info.attribute || value === "")) {
    value = true;
  } else if ((info.boolean || info.overloadedBoolean) && (typeof value !== "string" || value === info.attribute || value === "")) {
    value = Boolean(value);
  }
  if (value === null || value === undefined || value === false || typeof value === "number" && Number.isNaN(value)) {
    return "";
  }
  const name = stringifyEntities(info.attribute, Object.assign({}, state.settings.characterReferences, {
    subset: constants.name[x][y]
  }));
  if (value === true)
    return name;
  value = Array.isArray(value) ? (info.commaSeparated ? stringify : stringify2)(value, {
    padLeft: !state.settings.tightCommaSeparatedLists
  }) : String(value);
  if (state.settings.collapseEmptyAttributes && !value)
    return name;
  let result;
  if (state.settings.preferUnquoted) {
    result = stringifyEntities(value, Object.assign({}, state.settings.characterReferences, {
      attribute: true,
      subset: constants.unquoted[x][y]
    }));
  }
  if (result !== value) {
    let { quote } = state;
    if (state.settings.quoteSmart && ccount(value, quote) > ccount(value, state.alternative)) {
      quote = state.alternative;
    }
    result = quote + stringifyEntities(value, Object.assign({}, state.settings.characterReferences, {
      subset: (quote === "'" ? constants.single : constants.double)[x][y],
      attribute: true
    })) + quote;
  }
  return name + (result ? "=" + result : result);
}

// node_modules/hast-util-to-html/lib/handle/text.js
var textEntitySubset = ["<", "&"];
var raw = new Set([
  "iframe",
  "noembed",
  "noframes",
  "plaintext",
  "script",
  "style",
  "xmp"
]);
function text2(node, _, parent, state) {
  return parent && parent.type === "element" && state.schema.space === "html" && raw.has(parent.tagName) ? node.value : stringifyEntities(node.value, Object.assign({}, state.settings.characterReferences, {
    subset: textEntitySubset
  }));
}

// node_modules/hast-util-to-html/lib/handle/raw.js
function raw2(node, index, parent, state) {
  return state.settings.allowDangerousHtml ? node.value : text2(node, index, parent, state);
}

// node_modules/hast-util-to-html/lib/handle/root.js
function root2(node, _1, _2, state) {
  return state.all(node);
}

// node_modules/hast-util-to-html/lib/handle/index.js
var handle = zwitch("type", {
  invalid,
  unknown,
  handlers: { comment: comment2, doctype: doctype2, element: element2, raw: raw2, root: root2, text: text2 }
});
function invalid(node) {
  throw new Error("Expected node, not `" + node + "`");
}
function unknown(node_) {
  const node = node_;
  throw new Error("Cannot compile unknown node `" + node.type + "`");
}

// node_modules/hast-util-to-html/lib/index.js
var emptyOptions = {};
var emptyCharacterReferences = {};
var emptyChildren2 = [];
function toHtml(tree, options) {
  const options_ = options || emptyOptions;
  const quote = options_.quote || '"';
  if (quote !== '"' && quote !== "'") {
    throw new Error("Invalid quote `" + quote + "`, expected `'` or `\"`");
  }
  const alternative = quote === '"' ? "'" : '"';
  const state = {
    one,
    all,
    settings: {
      omitOptionalTags: options_.omitOptionalTags || false,
      allowParseErrors: options_.allowParseErrors || false,
      allowDangerousCharacters: options_.allowDangerousCharacters || false,
      quoteSmart: options_.quoteSmart || false,
      preferUnquoted: options_.preferUnquoted || false,
      tightAttributes: options_.tightAttributes || false,
      upperDoctype: options_.upperDoctype || false,
      tightDoctype: options_.tightDoctype || false,
      bogusComments: options_.bogusComments || false,
      tightCommaSeparatedLists: options_.tightCommaSeparatedLists || false,
      tightSelfClosing: options_.tightSelfClosing || false,
      collapseEmptyAttributes: options_.collapseEmptyAttributes || false,
      allowDangerousHtml: options_.allowDangerousHtml || false,
      voids: options_.voids || htmlVoidElements,
      characterReferences: options_.characterReferences || emptyCharacterReferences,
      closeSelfClosing: options_.closeSelfClosing || false,
      closeEmptyElements: options_.closeEmptyElements || false
    },
    schema: options_.space === "svg" ? svg2 : html2,
    quote,
    alternative
  };
  return state.one(Array.isArray(tree) ? { type: "root", children: tree } : tree, undefined, undefined);
}
function one(node, index, parent) {
  return handle(node, index, parent, this);
}
function all(parent) {
  const results = [];
  const children = parent && parent.children || emptyChildren2;
  let index = -1;
  while (++index < children.length) {
    results[index] = this.one(children[index], index, parent);
  }
  return results.join("");
}
// node_modules/mdast-util-to-string/lib/index.js
var emptyOptions2 = {};
function toString2(value, options) {
  const settings = options || emptyOptions2;
  const includeImageAlt = typeof settings.includeImageAlt === "boolean" ? settings.includeImageAlt : true;
  const includeHtml = typeof settings.includeHtml === "boolean" ? settings.includeHtml : true;
  return one2(value, includeImageAlt, includeHtml);
}
function one2(value, includeImageAlt, includeHtml) {
  if (node(value)) {
    if ("value" in value) {
      return value.type === "html" && !includeHtml ? "" : value.value;
    }
    if (includeImageAlt && "alt" in value && value.alt) {
      return value.alt;
    }
    if ("children" in value) {
      return all2(value.children, includeImageAlt, includeHtml);
    }
  }
  if (Array.isArray(value)) {
    return all2(value, includeImageAlt, includeHtml);
  }
  return "";
}
function all2(values, includeImageAlt, includeHtml) {
  const result = [];
  let index = -1;
  while (++index < values.length) {
    result[index] = one2(values[index], includeImageAlt, includeHtml);
  }
  return result.join("");
}
function node(value) {
  return Boolean(value && typeof value === "object");
}
// node_modules/decode-named-character-reference/index.dom.js
var element3 = document.createElement("i");
function decodeNamedCharacterReference(value) {
  const characterReference = "&" + value + ";";
  element3.innerHTML = characterReference;
  const character = element3.textContent;
  if (character.charCodeAt(character.length - 1) === 59 && value !== "semi") {
    return false;
  }
  return character === characterReference ? false : character;
}

// node_modules/micromark-util-chunked/index.js
function splice(list, start, remove, items) {
  const end = list.length;
  let chunkStart = 0;
  let parameters;
  if (start < 0) {
    start = -start > end ? 0 : end + start;
  } else {
    start = start > end ? end : start;
  }
  remove = remove > 0 ? remove : 0;
  if (items.length < 1e4) {
    parameters = Array.from(items);
    parameters.unshift(start, remove);
    list.splice(...parameters);
  } else {
    if (remove)
      list.splice(start, remove);
    while (chunkStart < items.length) {
      parameters = items.slice(chunkStart, chunkStart + 1e4);
      parameters.unshift(start, 0);
      list.splice(...parameters);
      chunkStart += 1e4;
      start += 1e4;
    }
  }
}
function push(list, items) {
  if (list.length > 0) {
    splice(list, list.length, 0, items);
    return list;
  }
  return items;
}

// node_modules/micromark-util-combine-extensions/index.js
var hasOwnProperty = {}.hasOwnProperty;
function combineExtensions(extensions) {
  const all = {};
  let index = -1;
  while (++index < extensions.length) {
    syntaxExtension(all, extensions[index]);
  }
  return all;
}
function syntaxExtension(all, extension) {
  let hook;
  for (hook in extension) {
    const maybe = hasOwnProperty.call(all, hook) ? all[hook] : undefined;
    const left = maybe || (all[hook] = {});
    const right = extension[hook];
    let code;
    if (right) {
      for (code in right) {
        if (!hasOwnProperty.call(left, code))
          left[code] = [];
        const value = right[code];
        constructs(left[code], Array.isArray(value) ? value : value ? [value] : []);
      }
    }
  }
}
function constructs(existing, list) {
  let index = -1;
  const before = [];
  while (++index < list.length) {
    (list[index].add === "after" ? existing : before).push(list[index]);
  }
  splice(existing, 0, 0, before);
}

// node_modules/micromark-util-decode-numeric-character-reference/index.js
function decodeNumericCharacterReference(value, base) {
  const code = Number.parseInt(value, base);
  if (code < 9 || code === 11 || code > 13 && code < 32 || code > 126 && code < 160 || code > 55295 && code < 57344 || code > 64975 && code < 65008 || (code & 65535) === 65535 || (code & 65535) === 65534 || code > 1114111) {
    return "�";
  }
  return String.fromCodePoint(code);
}

// node_modules/micromark-util-normalize-identifier/index.js
function normalizeIdentifier(value) {
  return value.replace(/[\t\n\r ]+/g, " ").replace(/^ | $/g, "").toLowerCase().toUpperCase();
}

// node_modules/micromark-util-character/index.js
var asciiAlpha = regexCheck(/[A-Za-z]/);
var asciiAlphanumeric = regexCheck(/[\dA-Za-z]/);
var asciiAtext = regexCheck(/[#-'*+\--9=?A-Z^-~]/);
function asciiControl(code) {
  return code !== null && (code < 32 || code === 127);
}
var asciiDigit = regexCheck(/\d/);
var asciiHexDigit = regexCheck(/[\dA-Fa-f]/);
var asciiPunctuation = regexCheck(/[!-/:-@[-`{-~]/);
function markdownLineEnding(code) {
  return code !== null && code < -2;
}
function markdownLineEndingOrSpace(code) {
  return code !== null && (code < 0 || code === 32);
}
function markdownSpace(code) {
  return code === -2 || code === -1 || code === 32;
}
var unicodePunctuation = regexCheck(/\p{P}|\p{S}/u);
var unicodeWhitespace = regexCheck(/\s/);
function regexCheck(regex) {
  return check;
  function check(code) {
    return code !== null && code > -1 && regex.test(String.fromCharCode(code));
  }
}

// node_modules/micromark-util-sanitize-uri/index.js
function normalizeUri(value) {
  const result = [];
  let index = -1;
  let start = 0;
  let skip = 0;
  while (++index < value.length) {
    const code = value.charCodeAt(index);
    let replace = "";
    if (code === 37 && asciiAlphanumeric(value.charCodeAt(index + 1)) && asciiAlphanumeric(value.charCodeAt(index + 2))) {
      skip = 2;
    } else if (code < 128) {
      if (!/[!#$&-;=?-Z_a-z~]/.test(String.fromCharCode(code))) {
        replace = String.fromCharCode(code);
      }
    } else if (code > 55295 && code < 57344) {
      const next = value.charCodeAt(index + 1);
      if (code < 56320 && next > 56319 && next < 57344) {
        replace = String.fromCharCode(code, next);
        skip = 1;
      } else {
        replace = "�";
      }
    } else {
      replace = String.fromCharCode(code);
    }
    if (replace) {
      result.push(value.slice(start, index), encodeURIComponent(replace));
      start = index + skip + 1;
      replace = "";
    }
    if (skip) {
      index += skip;
      skip = 0;
    }
  }
  return result.join("") + value.slice(start);
}

// node_modules/micromark-factory-space/index.js
function factorySpace(effects, ok, type, max) {
  const limit = max ? max - 1 : Infinity;
  let size = 0;
  return start;
  function start(code) {
    if (markdownSpace(code)) {
      effects.enter(type);
      return prefix(code);
    }
    return ok(code);
  }
  function prefix(code) {
    if (markdownSpace(code) && size++ < limit) {
      effects.consume(code);
      return prefix;
    }
    effects.exit(type);
    return ok(code);
  }
}
function factorySpaceMinMax(effects, ok, nok, type, min, max) {
  let size = 0;
  return start;
  function start(code) {
    if (max > 0 && markdownSpace(code)) {
      effects.enter(type);
      return prefix(code);
    }
    return after(code);
  }
  function prefix(code) {
    if (markdownSpace(code) && size < max) {
      effects.consume(code);
      size++;
      return prefix;
    }
    effects.exit(type);
    return after(code);
  }
  function after(code) {
    return size >= min ? ok(code) : nok(code);
  }
}

// node_modules/micromark/lib/initialize/content.js
var content = {
  tokenize: initializeContent
};
function initializeContent(effects) {
  const contentStart = effects.attempt(this.parser.constructs.contentInitial, afterContentStartConstruct, paragraphInitial);
  let previous;
  return contentStart;
  function afterContentStartConstruct(code) {
    if (code === null) {
      effects.consume(code);
      return;
    }
    effects.enter("lineEnding");
    effects.consume(code);
    effects.exit("lineEnding");
    return factorySpace(effects, contentStart, "linePrefix");
  }
  function paragraphInitial(code) {
    effects.enter("paragraph");
    return lineStart(code);
  }
  function lineStart(code) {
    const token = effects.enter("chunkText", {
      contentType: "text",
      previous
    });
    if (previous) {
      previous.next = token;
    }
    previous = token;
    return data(code);
  }
  function data(code) {
    if (code === null) {
      effects.exit("chunkText");
      effects.exit("paragraph");
      effects.consume(code);
      return;
    }
    if (markdownLineEnding(code)) {
      effects.consume(code);
      effects.exit("chunkText");
      return lineStart;
    }
    effects.consume(code);
    return data;
  }
}

// node_modules/micromark-util-edit-map/index.js
class EditMap {
  constructor() {
    this.index = new Map;
    this.map = [];
  }
  add(index, remove, add) {
    addImplementation(this, index, remove, add, false);
  }
  addBefore(index, remove, add) {
    addImplementation(this, index, remove, add, true);
  }
  consume(events) {
    this.map.sort(function(a, b) {
      return a[0] - b[0];
    });
    if (this.map.length === 0) {
      return;
    }
    let index = this.map.length;
    const vecs = [];
    while (index > 0) {
      index -= 1;
      vecs.push(events.slice(this.map[index][0] + this.map[index][1]), this.map[index][2]);
      events.length = this.map[index][0];
    }
    vecs.push(events.slice());
    events.length = 0;
    let slice = vecs.pop();
    while (slice) {
      for (const element of slice) {
        events.push(element);
      }
      slice = vecs.pop();
    }
    this.map.length = 0;
    this.index.clear();
  }
}
function addImplementation(editMap, at, remove, add, before) {
  if (remove === 0 && add.length === 0) {
    return;
  }
  const existing = editMap.index.get(at);
  if (existing) {
    existing[1] += remove;
    if (before) {
      add.push(...existing[2]);
      existing[2] = add;
    } else {
      existing[2].push(...add);
    }
    return;
  }
  const change = [at, remove, add];
  editMap.map.push(change);
  editMap.index.set(at, change);
}

// node_modules/micromark/lib/initialize/document.js
var document2 = {
  tokenize: initializeDocument
};
var containerConstruct = {
  tokenize: tokenizeContainer
};
function initializeDocument(effects) {
  const self2 = this;
  const stack = [];
  let continued = 0;
  let childFlow;
  let childToken;
  let lineStartOffset;
  return start;
  function start(code) {
    if (continued < stack.length) {
      const item = stack[continued];
      self2.containerState = item[1];
      return effects.attempt(item[0].continuation, documentContinue, checkNewContainers)(code);
    }
    return checkNewContainers(code);
  }
  function documentContinue(code) {
    continued++;
    if (self2.containerState._closeFlow) {
      self2.containerState._closeFlow = undefined;
      if (childFlow) {
        closeFlow();
      }
      const indexBeforeExits = self2.events.length;
      let indexBeforeFlow = indexBeforeExits;
      let point;
      while (indexBeforeFlow--) {
        if (self2.events[indexBeforeFlow][0] === "exit" && self2.events[indexBeforeFlow][1].type === "chunkFlow") {
          point = self2.events[indexBeforeFlow][1].end;
          break;
        }
      }
      exitContainers(continued);
      let index = indexBeforeExits;
      while (index < self2.events.length) {
        self2.events[index][1].end = {
          ...point
        };
        index++;
      }
      const editMap = new EditMap;
      editMap.add(indexBeforeFlow + 1, 0, self2.events.slice(indexBeforeExits));
      editMap.add(indexBeforeExits, index - indexBeforeExits, []);
      editMap.consume(self2.events);
      return checkNewContainers(code);
    }
    return start(code);
  }
  function checkNewContainers(code) {
    if (continued === stack.length) {
      if (!childFlow) {
        return documentContinued(code);
      }
      if (childFlow.currentConstruct && childFlow.currentConstruct.concrete) {
        return flowStart(code);
      }
      self2.interrupt = Boolean(childFlow.currentConstruct && !childFlow._gfmTableDynamicInterruptHack);
    }
    self2.containerState = {};
    return effects.check(containerConstruct, thereIsANewContainer, thereIsNoNewContainer)(code);
  }
  function thereIsANewContainer(code) {
    if (childFlow) {
      closeFlow();
    }
    exitContainers(continued);
    return documentContinued(code);
  }
  function thereIsNoNewContainer(code) {
    self2.parser.lazy[self2.now().line] = continued !== stack.length;
    lineStartOffset = self2.now().offset;
    return flowStart(code);
  }
  function documentContinued(code) {
    self2.containerState = {};
    return effects.attempt(containerConstruct, containerContinue, flowStart)(code);
  }
  function containerContinue(code) {
    continued++;
    stack.push([self2.currentConstruct, self2.containerState]);
    return documentContinued(code);
  }
  function flowStart(code) {
    if (code === null) {
      if (childFlow) {
        closeFlow();
      }
      exitContainers(0);
      effects.consume(code);
      return;
    }
    childFlow = childFlow || self2.parser.flow(self2.now());
    effects.enter("chunkFlow", {
      _tokenizer: childFlow,
      contentType: "flow",
      previous: childToken
    });
    return flowContinue(code);
  }
  function flowContinue(code) {
    if (code === null) {
      writeToChild(effects.exit("chunkFlow"), true);
      exitContainers(0);
      effects.consume(code);
      return;
    }
    if (markdownLineEnding(code)) {
      effects.consume(code);
      writeToChild(effects.exit("chunkFlow"));
      continued = 0;
      self2.interrupt = undefined;
      return start;
    }
    effects.consume(code);
    return flowContinue;
  }
  function writeToChild(token, endOfFile) {
    const stream = self2.sliceStream(token);
    if (endOfFile) {
      stream.push(null);
    }
    token.previous = childToken;
    if (childToken) {
      childToken.next = token;
    }
    childToken = token;
    childFlow.defineSkip(token.start);
    childFlow.write(stream);
    if (self2.parser.lazy[token.start.line]) {
      let index = childFlow.events.length;
      while (index--) {
        if (childFlow.events[index][1].start.offset < lineStartOffset && (!childFlow.events[index][1].end || childFlow.events[index][1].end.offset > lineStartOffset)) {
          return;
        }
      }
      const indexBeforeExits = self2.events.length;
      let indexBeforeFlow = indexBeforeExits;
      let seen;
      let point;
      while (indexBeforeFlow--) {
        if (self2.events[indexBeforeFlow][0] === "exit" && self2.events[indexBeforeFlow][1].type === "chunkFlow") {
          if (seen) {
            point = self2.events[indexBeforeFlow][1].end;
            break;
          }
          seen = true;
        }
      }
      exitContainers(continued);
      index = indexBeforeExits;
      while (index < self2.events.length) {
        self2.events[index][1].end = {
          ...point
        };
        index++;
      }
      const editMap = new EditMap;
      editMap.add(indexBeforeFlow + 1, 0, self2.events.slice(indexBeforeExits));
      editMap.add(indexBeforeExits, index - indexBeforeExits, []);
      editMap.consume(self2.events);
    }
  }
  function exitContainers(size) {
    let index = stack.length;
    while (index-- > size) {
      const entry = stack[index];
      self2.containerState = entry[1];
      entry[0].exit.call(self2, effects);
    }
    stack.length = size;
  }
  function closeFlow() {
    childFlow.write([null]);
    childToken = undefined;
    childFlow = undefined;
    self2.containerState._closeFlow = undefined;
  }
}
function tokenizeContainer(effects, ok, nok) {
  return factorySpace(effects, effects.attempt(this.parser.constructs.document, ok, nok), "linePrefix", this.parser.constructs.disable.null.includes("codeIndented") ? undefined : 4);
}

// node_modules/micromark-util-classify-character/index.js
function classifyCharacter(code) {
  if (code === null || markdownLineEndingOrSpace(code) || unicodeWhitespace(code)) {
    return 1;
  }
  if (unicodePunctuation(code)) {
    return 2;
  }
}

// node_modules/micromark-util-resolve-all/index.js
function resolveAll(constructs, events, context) {
  const called = [];
  let index = -1;
  while (++index < constructs.length) {
    const resolve = constructs[index].resolveAll;
    if (resolve && !called.includes(resolve)) {
      events = resolve(events, context);
      called.push(resolve);
    }
  }
  return events;
}

// node_modules/micromark-core-commonmark/lib/attention.js
var attention = {
  name: "attention",
  resolveAll: resolveAllAttention,
  tokenize: tokenizeAttention
};
function resolveAllAttention(events, context) {
  let index = -1;
  let nextEvents;
  while (++index < events.length) {
    if (events[index][0] === "enter" && events[index][1].type === "attentionSequence" && events[index][1]._close) {
      let open = index;
      while (open--) {
        if (events[open][0] === "exit" && events[open][1].type === "attentionSequence" && events[open][1]._open && context.sliceSerialize(events[open][1]).charCodeAt(0) === context.sliceSerialize(events[index][1]).charCodeAt(0)) {
          if ((events[open][1]._close || events[index][1]._open) && (events[index][1].end.offset - events[index][1].start.offset) % 3 && !((events[open][1].end.offset - events[open][1].start.offset + events[index][1].end.offset - events[index][1].start.offset) % 3)) {
            continue;
          }
          const use = events[open][1].end.offset - events[open][1].start.offset > 1 && events[index][1].end.offset - events[index][1].start.offset > 1 ? 2 : 1;
          const start = {
            ...events[open][1].end
          };
          const end = {
            ...events[index][1].start
          };
          movePoint(start, -use);
          movePoint(end, use);
          const openingSequence = {
            type: use > 1 ? "strongSequence" : "emphasisSequence",
            start,
            end: {
              ...events[open][1].end
            }
          };
          const closingSequence = {
            type: use > 1 ? "strongSequence" : "emphasisSequence",
            start: {
              ...events[index][1].start
            },
            end
          };
          const text = {
            type: use > 1 ? "strongText" : "emphasisText",
            start: {
              ...events[open][1].end
            },
            end: {
              ...events[index][1].start
            }
          };
          const group = {
            type: use > 1 ? "strong" : "emphasis",
            start: {
              ...openingSequence.start
            },
            end: {
              ...closingSequence.end
            }
          };
          events[open][1].end = {
            ...openingSequence.start
          };
          events[index][1].start = {
            ...closingSequence.end
          };
          nextEvents = [];
          if (events[open][1].end.offset - events[open][1].start.offset) {
            nextEvents = push(nextEvents, [["enter", events[open][1], context], ["exit", events[open][1], context]]);
          }
          nextEvents = push(nextEvents, [["enter", group, context], ["enter", openingSequence, context], ["exit", openingSequence, context], ["enter", text, context]]);
          nextEvents = push(nextEvents, resolveAll(context.parser.constructs.insideSpan.null, events.slice(open + 1, index), context));
          nextEvents = push(nextEvents, [["exit", text, context], ["enter", closingSequence, context], ["exit", closingSequence, context], ["exit", group, context]]);
          let offset = 0;
          if (events[index][1].end.offset - events[index][1].start.offset) {
            offset = 2;
            nextEvents = push(nextEvents, [["enter", events[index][1], context], ["exit", events[index][1], context]]);
          }
          splice(events, open - 1, index - open + 3, nextEvents);
          index = open + nextEvents.length - offset - 2;
          break;
        }
      }
    }
  }
  index = -1;
  while (++index < events.length) {
    if (events[index][1].type === "attentionSequence") {
      events[index][1].type = "data";
    }
  }
  return events;
}
function tokenizeAttention(effects, ok) {
  const attentionMarkers = this.parser.constructs.attentionMarkers.null;
  const previous = this.previous;
  const before = classifyCharacter(previous);
  let marker;
  return start;
  function start(code) {
    marker = code;
    effects.enter("attentionSequence");
    return inside(code);
  }
  function inside(code) {
    if (code === marker) {
      effects.consume(code);
      return inside;
    }
    const token = effects.exit("attentionSequence");
    const after = classifyCharacter(code);
    const open = !after || after === 2 && before || attentionMarkers.includes(code) && code !== 42 && code !== 95;
    const close = !before || before === 2 && after || attentionMarkers.includes(previous) && previous !== 42 && previous !== 95;
    token._open = Boolean(marker === 42 ? open : open && (before || !close));
    token._close = Boolean(marker === 42 ? close : close && (after || !open));
    return ok(code);
  }
}
function movePoint(point, offset) {
  point.column += offset;
  point.offset += offset;
  point._bufferIndex += offset;
}
// node_modules/micromark-core-commonmark/lib/autolink.js
var autolink = {
  name: "autolink",
  tokenize: tokenizeAutolink
};
function tokenizeAutolink(effects, ok, nok) {
  let size = 0;
  return start;
  function start(code) {
    effects.enter("autolink");
    effects.enter("autolinkMarker");
    effects.consume(code);
    effects.exit("autolinkMarker");
    effects.enter("autolinkProtocol");
    return open;
  }
  function open(code) {
    if (asciiAlpha(code)) {
      effects.consume(code);
      return schemeOrEmailAtext;
    }
    if (code === 64) {
      return nok(code);
    }
    return emailAtext(code);
  }
  function schemeOrEmailAtext(code) {
    if (code === 43 || code === 45 || code === 46 || asciiAlphanumeric(code)) {
      size = 1;
      return schemeInsideOrEmailAtext(code);
    }
    return emailAtext(code);
  }
  function schemeInsideOrEmailAtext(code) {
    if (code === 58) {
      effects.consume(code);
      size = 0;
      return urlInside;
    }
    if ((code === 43 || code === 45 || code === 46 || asciiAlphanumeric(code)) && size++ < 32) {
      effects.consume(code);
      return schemeInsideOrEmailAtext;
    }
    size = 0;
    return emailAtext(code);
  }
  function urlInside(code) {
    if (code === 62) {
      effects.exit("autolinkProtocol");
      effects.enter("autolinkMarker");
      effects.consume(code);
      effects.exit("autolinkMarker");
      effects.exit("autolink");
      return ok;
    }
    if (code === null || code === 32 || code === 60 || asciiControl(code)) {
      return nok(code);
    }
    effects.consume(code);
    return urlInside;
  }
  function emailAtext(code) {
    if (code === 64) {
      effects.consume(code);
      return emailAtSignOrDot;
    }
    if (asciiAtext(code)) {
      effects.consume(code);
      return emailAtext;
    }
    return nok(code);
  }
  function emailAtSignOrDot(code) {
    return asciiAlphanumeric(code) ? emailLabel(code) : nok(code);
  }
  function emailLabel(code) {
    if (code === 46) {
      effects.consume(code);
      size = 0;
      return emailAtSignOrDot;
    }
    if (code === 62) {
      effects.exit("autolinkProtocol").type = "autolinkEmail";
      effects.enter("autolinkMarker");
      effects.consume(code);
      effects.exit("autolinkMarker");
      effects.exit("autolink");
      return ok;
    }
    return emailValue(code);
  }
  function emailValue(code) {
    if ((code === 45 || asciiAlphanumeric(code)) && size++ < 63) {
      const next = code === 45 ? emailValue : emailLabel;
      effects.consume(code);
      return next;
    }
    return nok(code);
  }
}
// node_modules/micromark-core-commonmark/lib/blank-line.js
var blankLine = {
  partial: true,
  tokenize: tokenizeBlankLine
};
function tokenizeBlankLine(effects, ok, nok) {
  return start;
  function start(code) {
    return markdownSpace(code) ? factorySpace(effects, after, "linePrefix")(code) : after(code);
  }
  function after(code) {
    return code === null || markdownLineEnding(code) ? ok(code) : nok(code);
  }
}
// node_modules/micromark-core-commonmark/lib/block-quote.js
var blockQuote = {
  continuation: {
    tokenize: tokenizeBlockQuoteContinuation
  },
  exit: exit2,
  name: "blockQuote",
  tokenize: tokenizeBlockQuoteStart
};
function tokenizeBlockQuoteStart(effects, ok, nok) {
  const self2 = this;
  return start;
  function start(code) {
    if (code === 62) {
      const state = self2.containerState;
      if (!state.open) {
        effects.enter("blockQuote", {
          _container: true
        });
        state.open = true;
      }
      effects.enter("blockQuotePrefix");
      effects.enter("blockQuoteMarker");
      effects.consume(code);
      effects.exit("blockQuoteMarker");
      return after;
    }
    return nok(code);
  }
  function after(code) {
    if (markdownSpace(code)) {
      effects.enter("blockQuotePrefixWhitespace");
      effects.consume(code);
      effects.exit("blockQuotePrefixWhitespace");
      effects.exit("blockQuotePrefix");
      return ok;
    }
    effects.exit("blockQuotePrefix");
    return ok(code);
  }
}
function tokenizeBlockQuoteContinuation(effects, ok, nok) {
  const self2 = this;
  return contStart;
  function contStart(code) {
    if (markdownSpace(code)) {
      return factorySpace(effects, contBefore, "linePrefix", self2.parser.constructs.disable.null.includes("codeIndented") ? undefined : 4)(code);
    }
    return contBefore(code);
  }
  function contBefore(code) {
    return effects.attempt(blockQuote, ok, nok)(code);
  }
}
function exit2(effects) {
  effects.exit("blockQuote");
}
// node_modules/micromark-core-commonmark/lib/character-escape.js
var characterEscape = {
  name: "characterEscape",
  tokenize: tokenizeCharacterEscape
};
function tokenizeCharacterEscape(effects, ok, nok) {
  return start;
  function start(code) {
    effects.enter("characterEscape");
    effects.enter("escapeMarker");
    effects.consume(code);
    effects.exit("escapeMarker");
    return inside;
  }
  function inside(code) {
    if (asciiPunctuation(code)) {
      effects.enter("characterEscapeValue");
      effects.consume(code);
      effects.exit("characterEscapeValue");
      effects.exit("characterEscape");
      return ok;
    }
    return nok(code);
  }
}
// node_modules/micromark-core-commonmark/lib/character-reference.js
var characterReference = {
  name: "characterReference",
  tokenize: tokenizeCharacterReference
};
function tokenizeCharacterReference(effects, ok, nok) {
  const self2 = this;
  let size = 0;
  let max;
  let test;
  return start;
  function start(code) {
    effects.enter("characterReference");
    effects.enter("characterReferenceMarker");
    effects.consume(code);
    effects.exit("characterReferenceMarker");
    return open;
  }
  function open(code) {
    if (code === 35) {
      effects.enter("characterReferenceMarkerNumeric");
      effects.consume(code);
      effects.exit("characterReferenceMarkerNumeric");
      return numeric;
    }
    effects.enter("characterReferenceValue");
    max = 31;
    test = asciiAlphanumeric;
    return value(code);
  }
  function numeric(code) {
    if (code === 88 || code === 120) {
      effects.enter("characterReferenceMarkerHexadecimal");
      effects.consume(code);
      effects.exit("characterReferenceMarkerHexadecimal");
      effects.enter("characterReferenceValue");
      max = 6;
      test = asciiHexDigit;
      return value;
    }
    effects.enter("characterReferenceValue");
    max = 7;
    test = asciiDigit;
    return value(code);
  }
  function value(code) {
    if (code === 59 && size) {
      const token = effects.exit("characterReferenceValue");
      if (test === asciiAlphanumeric && !decodeNamedCharacterReference(self2.sliceSerialize(token))) {
        return nok(code);
      }
      effects.enter("characterReferenceMarker");
      effects.consume(code);
      effects.exit("characterReferenceMarker");
      effects.exit("characterReference");
      return ok;
    }
    if (test(code) && size++ < max) {
      effects.consume(code);
      return value;
    }
    return nok(code);
  }
}
// node_modules/micromark-core-commonmark/lib/partial-non-lazy-continuation.js
var nonLazyContinuation = {
  partial: true,
  tokenize: tokenizeNonLazyContinuation
};
function tokenizeNonLazyContinuation(effects, ok, nok) {
  const self2 = this;
  return start;
  function start(code) {
    if (code === null) {
      return nok(code);
    }
    effects.enter("lineEnding");
    effects.consume(code);
    effects.exit("lineEnding");
    return after;
  }
  function after(code) {
    return self2.parser.lazy[self2.now().line] ? nok(code) : ok(code);
  }
}

// node_modules/micromark-core-commonmark/lib/code-fenced.js
var codeFenced = {
  concrete: true,
  name: "codeFenced",
  tokenize: tokenizeCodeFenced
};
function tokenizeCodeFenced(effects, ok, nok) {
  const self2 = this;
  const closeStart = {
    partial: true,
    tokenize: tokenizeCloseStart
  };
  let initialPrefix = 0;
  let sizeOpen = 0;
  let marker;
  return start;
  function start(code) {
    return beforeSequenceOpen(code);
  }
  function beforeSequenceOpen(code) {
    const tail = self2.events[self2.events.length - 1];
    initialPrefix = tail && tail[1].type === "linePrefix" ? tail[2].sliceSerialize(tail[1], true).length : 0;
    marker = code;
    effects.enter("codeFenced");
    effects.enter("codeFencedFence");
    effects.enter("codeFencedFenceSequence");
    return sequenceOpen(code);
  }
  function sequenceOpen(code) {
    if (code === marker) {
      sizeOpen++;
      effects.consume(code);
      return sequenceOpen;
    }
    if (sizeOpen < 3) {
      return nok(code);
    }
    effects.exit("codeFencedFenceSequence");
    return markdownSpace(code) ? factorySpace(effects, infoBefore, "whitespace")(code) : infoBefore(code);
  }
  function infoBefore(code) {
    if (code === null || markdownLineEnding(code)) {
      effects.exit("codeFencedFence");
      return self2.interrupt ? ok(code) : effects.check(nonLazyContinuation, atNonLazyBreak, after)(code);
    }
    effects.enter("codeFencedFenceInfo");
    effects.enter("chunkString", {
      contentType: "string"
    });
    return info(code);
  }
  function info(code) {
    if (code === null || markdownLineEnding(code)) {
      effects.exit("chunkString");
      effects.exit("codeFencedFenceInfo");
      return infoBefore(code);
    }
    if (markdownSpace(code)) {
      effects.exit("chunkString");
      effects.exit("codeFencedFenceInfo");
      return factorySpace(effects, metaBefore, "whitespace")(code);
    }
    if (code === 96 && code === marker) {
      return nok(code);
    }
    effects.consume(code);
    return info;
  }
  function metaBefore(code) {
    if (code === null || markdownLineEnding(code)) {
      return infoBefore(code);
    }
    effects.enter("codeFencedFenceMeta");
    effects.enter("chunkString", {
      contentType: "string"
    });
    return meta(code);
  }
  function meta(code) {
    if (code === null || markdownLineEnding(code)) {
      effects.exit("chunkString");
      effects.exit("codeFencedFenceMeta");
      return infoBefore(code);
    }
    if (code === 96 && code === marker) {
      return nok(code);
    }
    effects.consume(code);
    return meta;
  }
  function atNonLazyBreak(code) {
    return effects.attempt(closeStart, after, contentBefore)(code);
  }
  function contentBefore(code) {
    effects.enter("lineEnding");
    effects.consume(code);
    effects.exit("lineEnding");
    return contentStart;
  }
  function contentStart(code) {
    return initialPrefix > 0 && markdownSpace(code) ? factorySpace(effects, beforeContentChunk, "linePrefix", initialPrefix + 1)(code) : beforeContentChunk(code);
  }
  function beforeContentChunk(code) {
    if (code === null || markdownLineEnding(code)) {
      return effects.check(nonLazyContinuation, atNonLazyBreak, after)(code);
    }
    effects.enter("codeFlowValue");
    return contentChunk(code);
  }
  function contentChunk(code) {
    if (code === null || markdownLineEnding(code)) {
      effects.exit("codeFlowValue");
      return beforeContentChunk(code);
    }
    effects.consume(code);
    return contentChunk;
  }
  function after(code) {
    effects.exit("codeFenced");
    return ok(code);
  }
  function tokenizeCloseStart(effects, ok, nok) {
    let size = 0;
    return startBefore;
    function startBefore(code) {
      effects.enter("lineEnding");
      effects.consume(code);
      effects.exit("lineEnding");
      return start;
    }
    function start(code) {
      effects.enter("codeFencedFence");
      return markdownSpace(code) ? factorySpace(effects, beforeSequenceClose, "linePrefix", self2.parser.constructs.disable.null.includes("codeIndented") ? undefined : 4)(code) : beforeSequenceClose(code);
    }
    function beforeSequenceClose(code) {
      if (code === marker) {
        effects.enter("codeFencedFenceSequence");
        return sequenceClose(code);
      }
      return nok(code);
    }
    function sequenceClose(code) {
      if (code === marker) {
        size++;
        effects.consume(code);
        return sequenceClose;
      }
      if (size >= sizeOpen) {
        effects.exit("codeFencedFenceSequence");
        return markdownSpace(code) ? factorySpace(effects, sequenceCloseAfter, "whitespace")(code) : sequenceCloseAfter(code);
      }
      return nok(code);
    }
    function sequenceCloseAfter(code) {
      if (code === null || markdownLineEnding(code)) {
        effects.exit("codeFencedFence");
        return ok(code);
      }
      return nok(code);
    }
  }
}
// node_modules/micromark-core-commonmark/lib/code-indented.js
var codeIndented = {
  name: "codeIndented",
  tokenize: tokenizeCodeIndented
};
var furtherStart = {
  partial: true,
  tokenize: tokenizeFurtherStart
};
function tokenizeCodeIndented(effects, ok, nok) {
  return start;
  function start(code) {
    effects.enter("codeIndented");
    return factorySpaceMinMax(effects, atBreak, nok, "linePrefix", 4, 4)(code);
  }
  function atBreak(code) {
    if (code === null) {
      return after(code);
    }
    if (markdownLineEnding(code)) {
      return effects.attempt(furtherStart, atBreak, after)(code);
    }
    effects.enter("codeFlowValue");
    return inside(code);
  }
  function inside(code) {
    if (code === null || markdownLineEnding(code)) {
      effects.exit("codeFlowValue");
      return atBreak(code);
    }
    effects.consume(code);
    return inside;
  }
  function after(code) {
    effects.exit("codeIndented");
    return ok(code);
  }
}
function tokenizeFurtherStart(effects, ok, nok) {
  const self2 = this;
  return furtherStart;
  function furtherStart(code) {
    if (self2.parser.lazy[self2.now().line]) {
      return nok(code);
    }
    if (markdownLineEnding(code)) {
      effects.enter("lineEnding");
      effects.consume(code);
      effects.exit("lineEnding");
      return furtherStart;
    }
    return factorySpaceMinMax(effects, ok, onNotEnoughPrefix, "linePrefix", 4, 4)(code);
  }
  function onNotEnoughPrefix(code) {
    return markdownLineEnding(code) ? furtherStart(code) : nok(code);
  }
}
// node_modules/micromark-core-commonmark/lib/code-text.js
var codeText = {
  name: "codeText",
  previous,
  resolve: resolveCodeText,
  tokenize: tokenizeCodeText
};
function resolveCodeText(events) {
  let tailExitIndex = events.length - 4;
  let headEnterIndex = 3;
  let index;
  let enter;
  if ((events[headEnterIndex][1].type === "lineEnding" || events[headEnterIndex][1].type === "space") && (events[tailExitIndex][1].type === "lineEnding" || events[tailExitIndex][1].type === "space")) {
    index = headEnterIndex;
    while (++index < tailExitIndex) {
      if (events[index][1].type === "codeTextData") {
        events[headEnterIndex][1].type = "codeTextPadding";
        events[tailExitIndex][1].type = "codeTextPadding";
        headEnterIndex += 2;
        tailExitIndex -= 2;
        break;
      }
    }
  }
  index = headEnterIndex - 1;
  tailExitIndex++;
  while (++index <= tailExitIndex) {
    if (enter === undefined) {
      if (index !== tailExitIndex && events[index][1].type !== "lineEnding") {
        enter = index;
      }
    } else if (index === tailExitIndex || events[index][1].type === "lineEnding") {
      events[enter][1].type = "codeTextData";
      if (index !== enter + 2) {
        events[enter][1].end = events[index - 1][1].end;
        events.splice(enter + 2, index - enter - 2);
        tailExitIndex -= index - enter - 2;
        index = enter + 2;
      }
      enter = undefined;
    }
  }
  return events;
}
function previous(code) {
  return code !== 96 || this.events[this.events.length - 1][1].type === "characterEscape";
}
function tokenizeCodeText(effects, ok, nok) {
  const self2 = this;
  let sizeOpen = 0;
  let size;
  let token;
  return start;
  function start(code) {
    effects.enter("codeText");
    effects.enter("codeTextSequence");
    return sequenceOpen(code);
  }
  function sequenceOpen(code) {
    if (code === 96) {
      effects.consume(code);
      sizeOpen++;
      return sequenceOpen;
    }
    effects.exit("codeTextSequence");
    return between(code);
  }
  function between(code) {
    if (code === null) {
      return nok(code);
    }
    if (code === 32) {
      effects.enter("space");
      effects.consume(code);
      effects.exit("space");
      return between;
    }
    if (code === 96) {
      token = effects.enter("codeTextSequence");
      size = 0;
      return sequenceClose(code);
    }
    if (markdownLineEnding(code)) {
      effects.enter("lineEnding");
      effects.consume(code);
      effects.exit("lineEnding");
      return between;
    }
    effects.enter("codeTextData");
    return data(code);
  }
  function data(code) {
    if (code === null || code === 32 || code === 96 || markdownLineEnding(code)) {
      effects.exit("codeTextData");
      return between(code);
    }
    effects.consume(code);
    return data;
  }
  function sequenceClose(code) {
    if (code === 96) {
      effects.consume(code);
      size++;
      return sequenceClose;
    }
    if (size === sizeOpen) {
      effects.exit("codeTextSequence");
      effects.exit("codeText");
      return ok(code);
    }
    token.type = "codeTextData";
    return data(code);
  }
}
// node_modules/micromark-util-subtokenize/lib/splice-buffer.js
class SpliceBuffer {
  constructor(initial) {
    this.left = initial ? [...initial] : [];
    this.right = [];
  }
  get(index) {
    if (index < 0 || index >= this.left.length + this.right.length) {
      throw new RangeError("Cannot access index `" + index + "` in a splice buffer of size `" + (this.left.length + this.right.length) + "`");
    }
    if (index < this.left.length)
      return this.left[index];
    return this.right[this.right.length - index + this.left.length - 1];
  }
  get length() {
    return this.left.length + this.right.length;
  }
  shift() {
    this.setCursor(0);
    return this.right.pop();
  }
  slice(start, end) {
    const stop = end === null || end === undefined ? Number.POSITIVE_INFINITY : end;
    if (stop < this.left.length) {
      return this.left.slice(start, stop);
    }
    if (start > this.left.length) {
      return this.right.slice(this.right.length - stop + this.left.length, this.right.length - start + this.left.length).reverse();
    }
    return this.left.slice(start).concat(this.right.slice(this.right.length - stop + this.left.length).reverse());
  }
  splice(start, deleteCount, items) {
    const count = deleteCount || 0;
    this.setCursor(Math.trunc(start));
    const removed = this.right.splice(this.right.length - count, Number.POSITIVE_INFINITY);
    if (items)
      chunkedPush(this.left, items);
    return removed.reverse();
  }
  pop() {
    this.setCursor(Number.POSITIVE_INFINITY);
    return this.left.pop();
  }
  push(item) {
    this.setCursor(Number.POSITIVE_INFINITY);
    this.left.push(item);
  }
  pushMany(items) {
    this.setCursor(Number.POSITIVE_INFINITY);
    chunkedPush(this.left, items);
  }
  unshift(item) {
    this.setCursor(0);
    this.right.push(item);
  }
  unshiftMany(items) {
    this.setCursor(0);
    chunkedPush(this.right, items.reverse());
  }
  setCursor(n) {
    if (n === this.left.length || n > this.left.length && this.right.length === 0 || n < 0 && this.left.length === 0)
      return;
    if (n < this.left.length) {
      const removed = this.left.splice(n, Number.POSITIVE_INFINITY);
      chunkedPush(this.right, removed.reverse());
    } else {
      const removed = this.right.splice(this.left.length + this.right.length - n, Number.POSITIVE_INFINITY);
      chunkedPush(this.left, removed.reverse());
    }
  }
}
function chunkedPush(list, right) {
  let chunkStart = 0;
  if (right.length < 1e4) {
    list.push(...right);
  } else {
    while (chunkStart < right.length) {
      list.push(...right.slice(chunkStart, chunkStart + 1e4));
      chunkStart += 1e4;
    }
  }
}

// node_modules/micromark-util-subtokenize/index.js
function subtokenize(eventsArray) {
  const jumps = {};
  let index = -1;
  let event;
  let lineIndex;
  let otherIndex;
  let otherEvent;
  let parameters;
  let subevents;
  let more;
  const events = new SpliceBuffer(eventsArray);
  while (++index < events.length) {
    while (index in jumps) {
      index = jumps[index];
    }
    event = events.get(index);
    if (index && event[1].type === "chunkFlow" && events.get(index - 1)[1].type === "listItemPrefix") {
      subevents = event[1]._tokenizer.events;
      otherIndex = 0;
      if (otherIndex < subevents.length && subevents[otherIndex][1].type === "lineEndingBlank") {
        otherIndex += 2;
      }
      if (otherIndex < subevents.length && subevents[otherIndex][1].type === "content") {
        while (++otherIndex < subevents.length) {
          if (subevents[otherIndex][1].type === "content") {
            break;
          }
          if (subevents[otherIndex][1].type === "chunkText") {
            subevents[otherIndex][1]._isInFirstContentOfListItem = true;
            otherIndex++;
          }
        }
      }
    }
    if (event[0] === "enter") {
      if (event[1].contentType) {
        Object.assign(jumps, subcontent(events, index));
        index = jumps[index];
        more = true;
      }
    } else if (event[1]._container) {
      otherIndex = index;
      lineIndex = undefined;
      while (otherIndex--) {
        otherEvent = events.get(otherIndex);
        if (otherEvent[1].type === "lineEnding" || otherEvent[1].type === "lineEndingBlank") {
          if (otherEvent[0] === "enter") {
            if (lineIndex) {
              events.get(lineIndex)[1].type = "lineEndingBlank";
            }
            otherEvent[1].type = "lineEnding";
            lineIndex = otherIndex;
          }
        } else if (otherEvent[1].type === "linePrefix" || otherEvent[1].type === "listItemIndent") {} else {
          break;
        }
      }
      if (lineIndex) {
        event[1].end = {
          ...events.get(lineIndex)[1].start
        };
        parameters = events.slice(lineIndex, index);
        parameters.unshift(event);
        events.splice(lineIndex, index - lineIndex + 1, parameters);
      }
    }
  }
  splice(eventsArray, 0, Number.POSITIVE_INFINITY, events.slice(0));
  return !more;
}
function subcontent(events, eventIndex) {
  const token = events.get(eventIndex)[1];
  const context = events.get(eventIndex)[2];
  let startPosition = eventIndex - 1;
  const startPositions = [];
  let tokenizer = token._tokenizer;
  if (!tokenizer) {
    tokenizer = context.parser[token.contentType](token.start);
    if (token._contentTypeTextTrailing) {
      tokenizer._contentTypeTextTrailing = true;
    }
  }
  const childEvents = tokenizer.events;
  const jumps = [];
  const gaps = {};
  let stream;
  let previous;
  let index = -1;
  let current = token;
  let adjust = 0;
  let start = 0;
  const breaks = [start];
  while (current) {
    while (events.get(++startPosition)[1] !== current) {}
    startPositions.push(startPosition);
    if (!current._tokenizer) {
      stream = context.sliceStream(current);
      if (!current.next) {
        stream.push(null);
      }
      if (previous) {
        tokenizer.defineSkip(current.start);
      }
      if (current._isInFirstContentOfListItem) {
        tokenizer._gfmTasklistFirstContentOfListItem = true;
      }
      tokenizer.write(stream);
      if (current._isInFirstContentOfListItem) {
        tokenizer._gfmTasklistFirstContentOfListItem = undefined;
      }
    }
    previous = current;
    current = current.next;
  }
  current = token;
  while (++index < childEvents.length) {
    if (childEvents[index][0] === "exit" && childEvents[index - 1][0] === "enter" && childEvents[index][1].type === childEvents[index - 1][1].type && childEvents[index][1].start.line !== childEvents[index][1].end.line) {
      start = index + 1;
      breaks.push(start);
      current._tokenizer = undefined;
      current.previous = undefined;
      current = current.next;
    }
  }
  tokenizer.events = [];
  if (current) {
    current._tokenizer = undefined;
    current.previous = undefined;
  } else {
    breaks.pop();
  }
  index = breaks.length;
  while (index--) {
    const slice = childEvents.slice(breaks[index], breaks[index + 1]);
    const start = startPositions.pop();
    jumps.push([start, start + slice.length - 1]);
    events.splice(start, 2, slice);
  }
  jumps.reverse();
  index = -1;
  while (++index < jumps.length) {
    gaps[adjust + jumps[index][0]] = adjust + jumps[index][1];
    adjust += jumps[index][1] - jumps[index][0] - 1;
  }
  return gaps;
}

// node_modules/micromark-core-commonmark/lib/content.js
var content2 = {
  resolve: resolveContent,
  tokenize: tokenizeContent
};
var continuationConstruct = {
  partial: true,
  tokenize: tokenizeContinuation
};
function resolveContent(events) {
  subtokenize(events);
  return events;
}
function tokenizeContent(effects, ok) {
  let previous;
  return chunkStart;
  function chunkStart(code) {
    effects.enter("content");
    previous = effects.enter("chunkContent", {
      contentType: "content"
    });
    return chunkInside(code);
  }
  function chunkInside(code) {
    if (code === null) {
      return contentEnd(code);
    }
    if (markdownLineEnding(code)) {
      return effects.check(continuationConstruct, contentContinue, contentEnd)(code);
    }
    effects.consume(code);
    return chunkInside;
  }
  function contentEnd(code) {
    effects.exit("chunkContent");
    effects.exit("content");
    return ok(code);
  }
  function contentContinue(code) {
    effects.consume(code);
    effects.exit("chunkContent");
    previous.next = effects.enter("chunkContent", {
      contentType: "content",
      previous
    });
    previous = previous.next;
    return chunkInside;
  }
}
function tokenizeContinuation(effects, ok, nok) {
  const self2 = this;
  return startLookahead;
  function startLookahead(code) {
    effects.exit("chunkContent");
    effects.enter("lineEnding");
    effects.consume(code);
    effects.exit("lineEnding");
    return factorySpace(effects, prefixed, "linePrefix");
  }
  function prefixed(code) {
    if (code === null || markdownLineEnding(code)) {
      return nok(code);
    }
    const tail = self2.events[self2.events.length - 1];
    if (!self2.parser.constructs.disable.null.includes("codeIndented") && tail && tail[1].type === "linePrefix" && tail[2].sliceSerialize(tail[1], true).length >= 4) {
      return ok(code);
    }
    return effects.interrupt(self2.parser.constructs.flow, nok, ok)(code);
  }
}
// node_modules/micromark-factory-destination/index.js
function factoryDestination(effects, ok, nok, type, literalType, literalMarkerType, rawType, stringType, max) {
  const limit = max || Number.POSITIVE_INFINITY;
  let balance = 0;
  return start;
  function start(code) {
    if (code === 60) {
      effects.enter(type);
      effects.enter(literalType);
      effects.enter(literalMarkerType);
      effects.consume(code);
      effects.exit(literalMarkerType);
      return enclosedBefore;
    }
    if (code === null || code === 32 || code === 41 || asciiControl(code)) {
      return nok(code);
    }
    effects.enter(type);
    effects.enter(rawType);
    effects.enter(stringType);
    effects.enter("chunkString", {
      contentType: "string"
    });
    return raw(code);
  }
  function enclosedBefore(code) {
    if (code === 62) {
      effects.enter(literalMarkerType);
      effects.consume(code);
      effects.exit(literalMarkerType);
      effects.exit(literalType);
      effects.exit(type);
      return ok;
    }
    effects.enter(stringType);
    effects.enter("chunkString", {
      contentType: "string"
    });
    return enclosed(code);
  }
  function enclosed(code) {
    if (code === 62) {
      effects.exit("chunkString");
      effects.exit(stringType);
      return enclosedBefore(code);
    }
    if (code === null || code === 60 || markdownLineEnding(code)) {
      return nok(code);
    }
    effects.consume(code);
    return code === 92 ? enclosedEscape : enclosed;
  }
  function enclosedEscape(code) {
    if (code === 60 || code === 62 || code === 92) {
      effects.consume(code);
      return enclosed;
    }
    return enclosed(code);
  }
  function raw(code) {
    if (!balance && (code === null || code === 41 || markdownLineEndingOrSpace(code))) {
      effects.exit("chunkString");
      effects.exit(stringType);
      effects.exit(rawType);
      effects.exit(type);
      return ok(code);
    }
    if (balance < limit && code === 40) {
      effects.consume(code);
      balance++;
      return raw;
    }
    if (code === 41) {
      effects.consume(code);
      balance--;
      return raw;
    }
    if (code === null || code === 32 || code === 40 || asciiControl(code)) {
      return nok(code);
    }
    effects.consume(code);
    return code === 92 ? rawEscape : raw;
  }
  function rawEscape(code) {
    if (code === 40 || code === 41 || code === 92) {
      effects.consume(code);
      return raw;
    }
    return raw(code);
  }
}

// node_modules/micromark-factory-label/index.js
function factoryLabel(effects, ok, nok, type, markerType, stringType) {
  const self2 = this;
  let size = 0;
  let seen;
  return start;
  function start(code) {
    effects.enter(type);
    effects.enter(markerType);
    effects.consume(code);
    effects.exit(markerType);
    effects.enter(stringType);
    return atBreak;
  }
  function atBreak(code) {
    if (size > 999 || code === null || code === 91 || code === 93 && !seen || code === 94 && !size && "_hiddenFootnoteSupport" in self2.parser.constructs) {
      return nok(code);
    }
    if (code === 93) {
      effects.exit(stringType);
      effects.enter(markerType);
      effects.consume(code);
      effects.exit(markerType);
      effects.exit(type);
      return ok;
    }
    if (markdownLineEnding(code)) {
      effects.enter("lineEnding");
      effects.consume(code);
      effects.exit("lineEnding");
      return atBreak;
    }
    effects.enter("chunkString", {
      contentType: "string"
    });
    return labelInside(code);
  }
  function labelInside(code) {
    if (code === null || code === 91 || code === 93 || markdownLineEnding(code) || size++ > 999) {
      effects.exit("chunkString");
      return atBreak(code);
    }
    effects.consume(code);
    if (!seen)
      seen = !markdownSpace(code);
    return code === 92 ? labelEscape : labelInside;
  }
  function labelEscape(code) {
    if (code === 91 || code === 92 || code === 93) {
      effects.consume(code);
      size++;
      return labelInside;
    }
    return labelInside(code);
  }
}

// node_modules/micromark-factory-title/index.js
function factoryTitle(effects, ok, nok, type, markerType, stringType) {
  let marker;
  return start;
  function start(code) {
    if (code === 34 || code === 39 || code === 40) {
      effects.enter(type);
      effects.enter(markerType);
      effects.consume(code);
      effects.exit(markerType);
      marker = code === 40 ? 41 : code;
      return begin;
    }
    return nok(code);
  }
  function begin(code) {
    if (code === marker) {
      effects.enter(markerType);
      effects.consume(code);
      effects.exit(markerType);
      effects.exit(type);
      return ok;
    }
    effects.enter(stringType);
    return atBreak(code);
  }
  function atBreak(code) {
    if (code === marker) {
      effects.exit(stringType);
      return begin(marker);
    }
    if (code === null) {
      return nok(code);
    }
    if (markdownLineEnding(code)) {
      effects.enter("lineEnding");
      effects.consume(code);
      effects.exit("lineEnding");
      return factorySpace(effects, atBreak, "linePrefix");
    }
    effects.enter("chunkString", {
      contentType: "string"
    });
    return inside(code);
  }
  function inside(code) {
    if (code === marker || code === null || markdownLineEnding(code)) {
      effects.exit("chunkString");
      return atBreak(code);
    }
    effects.consume(code);
    return code === 92 ? escape : inside;
  }
  function escape(code) {
    if (code === marker || code === 92) {
      effects.consume(code);
      return inside;
    }
    return inside(code);
  }
}

// node_modules/micromark-factory-whitespace/index.js
function factoryWhitespace(effects, ok) {
  let seen;
  return start;
  function start(code) {
    if (markdownLineEnding(code)) {
      effects.enter("lineEnding");
      effects.consume(code);
      effects.exit("lineEnding");
      seen = true;
      return start;
    }
    if (markdownSpace(code)) {
      return factorySpace(effects, start, seen ? "linePrefix" : "lineSuffix")(code);
    }
    return ok(code);
  }
}

// node_modules/micromark-core-commonmark/lib/definition.js
var definition = {
  name: "definition",
  tokenize: tokenizeDefinition
};
var titleBefore = {
  partial: true,
  tokenize: tokenizeTitleBefore
};
function tokenizeDefinition(effects, ok, nok) {
  const self2 = this;
  let identifier;
  return start;
  function start(code) {
    effects.enter("definition");
    return before(code);
  }
  function before(code) {
    return factoryLabel.call(self2, effects, labelAfter, nok, "definitionLabel", "definitionLabelMarker", "definitionLabelString")(code);
  }
  function labelAfter(code) {
    identifier = normalizeIdentifier(self2.sliceSerialize(self2.events[self2.events.length - 1][1]).slice(1, -1));
    if (code === 58) {
      effects.enter("definitionMarker");
      effects.consume(code);
      effects.exit("definitionMarker");
      return markerAfter;
    }
    return nok(code);
  }
  function markerAfter(code) {
    return markdownLineEndingOrSpace(code) ? factoryWhitespace(effects, destinationBefore)(code) : destinationBefore(code);
  }
  function destinationBefore(code) {
    return factoryDestination(effects, destinationAfter, nok, "definitionDestination", "definitionDestinationLiteral", "definitionDestinationLiteralMarker", "definitionDestinationRaw", "definitionDestinationString")(code);
  }
  function destinationAfter(code) {
    return effects.attempt(titleBefore, after, after)(code);
  }
  function after(code) {
    return markdownSpace(code) ? factorySpace(effects, afterWhitespace, "whitespace")(code) : afterWhitespace(code);
  }
  function afterWhitespace(code) {
    if (code === null || markdownLineEnding(code)) {
      effects.exit("definition");
      self2.parser.defined.push(identifier);
      return ok(code);
    }
    return nok(code);
  }
}
function tokenizeTitleBefore(effects, ok, nok) {
  return titleBefore;
  function titleBefore(code) {
    return markdownLineEndingOrSpace(code) ? factoryWhitespace(effects, beforeMarker)(code) : nok(code);
  }
  function beforeMarker(code) {
    return factoryTitle(effects, titleAfter, nok, "definitionTitle", "definitionTitleMarker", "definitionTitleString")(code);
  }
  function titleAfter(code) {
    return markdownSpace(code) ? factorySpace(effects, titleAfterOptionalWhitespace, "whitespace")(code) : titleAfterOptionalWhitespace(code);
  }
  function titleAfterOptionalWhitespace(code) {
    return code === null || markdownLineEnding(code) ? ok(code) : nok(code);
  }
}
// node_modules/micromark-core-commonmark/lib/hard-break-escape.js
var hardBreakEscape = {
  name: "hardBreakEscape",
  tokenize: tokenizeHardBreakEscape
};
function tokenizeHardBreakEscape(effects, ok, nok) {
  return start;
  function start(code) {
    effects.enter("hardBreakEscape");
    effects.consume(code);
    return after;
  }
  function after(code) {
    if (markdownLineEnding(code)) {
      effects.exit("hardBreakEscape");
      return ok(code);
    }
    return nok(code);
  }
}
// node_modules/micromark-core-commonmark/lib/heading-atx.js
var headingAtx = {
  name: "headingAtx",
  resolve: resolveHeadingAtx,
  tokenize: tokenizeHeadingAtx
};
function resolveHeadingAtx(events, context) {
  let contentEnd = events.length - 2;
  let contentStart = 3;
  if (events[contentStart][1].type === "whitespace") {
    contentStart += 2;
  }
  if (contentEnd - 2 > contentStart && events[contentEnd][1].type === "whitespace") {
    contentEnd -= 2;
  }
  if (events[contentEnd][1].type === "atxHeadingSequence" && (contentStart === contentEnd - 1 || contentEnd - 4 > contentStart && events[contentEnd - 2][1].type === "whitespace")) {
    contentEnd -= contentStart + 1 === contentEnd ? 2 : 4;
  }
  if (contentEnd > contentStart) {
    const content = {
      type: "atxHeadingText",
      start: events[contentStart][1].start,
      end: events[contentEnd][1].end
    };
    const text = {
      type: "chunkText",
      start: events[contentStart][1].start,
      end: events[contentEnd][1].end,
      contentType: "text"
    };
    splice(events, contentStart, contentEnd - contentStart + 1, [["enter", content, context], ["enter", text, context], ["exit", text, context], ["exit", content, context]]);
  }
  return events;
}
function tokenizeHeadingAtx(effects, ok, nok) {
  let size = 0;
  return start;
  function start(code) {
    effects.enter("atxHeading");
    return before(code);
  }
  function before(code) {
    effects.enter("atxHeadingSequence");
    return sequenceOpen(code);
  }
  function sequenceOpen(code) {
    if (code === 35 && size++ < 6) {
      effects.consume(code);
      return sequenceOpen;
    }
    if (code === null || markdownLineEndingOrSpace(code)) {
      effects.exit("atxHeadingSequence");
      return atBreak(code);
    }
    return nok(code);
  }
  function atBreak(code) {
    if (code === 35) {
      effects.enter("atxHeadingSequence");
      return sequenceFurther(code);
    }
    if (code === null || markdownLineEnding(code)) {
      effects.exit("atxHeading");
      return ok(code);
    }
    if (markdownSpace(code)) {
      return factorySpace(effects, atBreak, "whitespace")(code);
    }
    effects.enter("atxHeadingText");
    return data(code);
  }
  function sequenceFurther(code) {
    if (code === 35) {
      effects.consume(code);
      return sequenceFurther;
    }
    effects.exit("atxHeadingSequence");
    return atBreak(code);
  }
  function data(code) {
    if (code === null || code === 35 || markdownLineEndingOrSpace(code)) {
      effects.exit("atxHeadingText");
      return atBreak(code);
    }
    effects.consume(code);
    return data;
  }
}
// node_modules/micromark-util-html-tag-name/index.js
var htmlBlockNames = [
  "address",
  "article",
  "aside",
  "base",
  "basefont",
  "blockquote",
  "body",
  "caption",
  "center",
  "col",
  "colgroup",
  "dd",
  "details",
  "dialog",
  "dir",
  "div",
  "dl",
  "dt",
  "fieldset",
  "figcaption",
  "figure",
  "footer",
  "form",
  "frame",
  "frameset",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "head",
  "header",
  "hr",
  "html",
  "iframe",
  "legend",
  "li",
  "link",
  "main",
  "menu",
  "menuitem",
  "nav",
  "noframes",
  "ol",
  "optgroup",
  "option",
  "p",
  "param",
  "search",
  "section",
  "summary",
  "table",
  "tbody",
  "td",
  "tfoot",
  "th",
  "thead",
  "title",
  "tr",
  "track",
  "ul"
];
var htmlRawNames = ["pre", "script", "style", "textarea"];

// node_modules/micromark-core-commonmark/lib/html-flow.js
var htmlFlow = {
  concrete: true,
  name: "htmlFlow",
  resolveTo: resolveToHtmlFlow,
  tokenize: tokenizeHtmlFlow
};
var blankLineBefore = {
  partial: true,
  tokenize: tokenizeBlankLineBefore
};
function resolveToHtmlFlow(events) {
  let index = events.length;
  while (index--) {
    if (events[index][0] === "enter" && events[index][1].type === "htmlFlow") {
      break;
    }
  }
  if (index > 1 && events[index - 2][1].type === "linePrefix") {
    events[index][1].start = events[index - 2][1].start;
    events[index + 1][1].start = events[index - 2][1].start;
    events.splice(index - 2, 2);
  }
  return events;
}
function tokenizeHtmlFlow(effects, ok, nok) {
  const self2 = this;
  let marker;
  let closingTag;
  let buffer;
  let index;
  let markerB;
  return start;
  function start(code) {
    return before(code);
  }
  function before(code) {
    effects.enter("htmlFlow");
    effects.enter("htmlFlowData");
    effects.consume(code);
    return open;
  }
  function open(code) {
    if (code === 33) {
      effects.consume(code);
      return declarationOpen;
    }
    if (code === 47) {
      effects.consume(code);
      closingTag = true;
      return tagCloseStart;
    }
    if (code === 63) {
      effects.consume(code);
      marker = 3;
      return self2.interrupt ? ok : continuationDeclarationInside;
    }
    if (asciiAlpha(code)) {
      effects.consume(code);
      buffer = String.fromCharCode(code);
      return tagName;
    }
    return nok(code);
  }
  function declarationOpen(code) {
    if (code === 45) {
      effects.consume(code);
      marker = 2;
      return commentOpenInside;
    }
    if (code === 91) {
      effects.consume(code);
      marker = 5;
      index = 0;
      return cdataOpenInside;
    }
    if (asciiAlpha(code)) {
      effects.consume(code);
      marker = 4;
      return self2.interrupt ? ok : continuationDeclarationInside;
    }
    return nok(code);
  }
  function commentOpenInside(code) {
    if (code === 45) {
      effects.consume(code);
      return self2.interrupt ? ok : continuationDeclarationInside;
    }
    return nok(code);
  }
  function cdataOpenInside(code) {
    const value = "CDATA[";
    if (code === value.charCodeAt(index++)) {
      effects.consume(code);
      if (index === value.length) {
        return self2.interrupt ? ok : continuation;
      }
      return cdataOpenInside;
    }
    return nok(code);
  }
  function tagCloseStart(code) {
    if (asciiAlpha(code)) {
      effects.consume(code);
      buffer = String.fromCharCode(code);
      return tagName;
    }
    return nok(code);
  }
  function tagName(code) {
    if (code === null || code === 47 || code === 62 || markdownLineEndingOrSpace(code)) {
      const slash = code === 47;
      const name = buffer.toLowerCase();
      if (!slash && !closingTag && htmlRawNames.includes(name)) {
        marker = 1;
        return self2.interrupt ? ok(code) : continuation(code);
      }
      if (htmlBlockNames.includes(buffer.toLowerCase())) {
        marker = 6;
        if (slash) {
          effects.consume(code);
          return basicSelfClosing;
        }
        return self2.interrupt ? ok(code) : continuation(code);
      }
      marker = 7;
      return self2.interrupt && !self2.parser.lazy[self2.now().line] ? nok(code) : closingTag ? completeClosingTagAfter(code) : completeAttributeNameBefore(code);
    }
    if (code === 45 || asciiAlphanumeric(code)) {
      effects.consume(code);
      buffer += String.fromCharCode(code);
      return tagName;
    }
    return nok(code);
  }
  function basicSelfClosing(code) {
    if (code === 62) {
      effects.consume(code);
      return self2.interrupt ? ok : continuation;
    }
    return nok(code);
  }
  function completeClosingTagAfter(code) {
    if (markdownSpace(code)) {
      effects.consume(code);
      return completeClosingTagAfter;
    }
    return completeEnd(code);
  }
  function completeAttributeNameBefore(code) {
    if (code === 47) {
      effects.consume(code);
      return completeEnd;
    }
    if (code === 58 || code === 95 || asciiAlpha(code)) {
      effects.consume(code);
      return completeAttributeName;
    }
    if (markdownSpace(code)) {
      effects.consume(code);
      return completeAttributeNameBefore;
    }
    return completeEnd(code);
  }
  function completeAttributeName(code) {
    if (code === 45 || code === 46 || code === 58 || code === 95 || asciiAlphanumeric(code)) {
      effects.consume(code);
      return completeAttributeName;
    }
    return completeAttributeNameAfter(code);
  }
  function completeAttributeNameAfter(code) {
    if (code === 61) {
      effects.consume(code);
      return completeAttributeValueBefore;
    }
    if (markdownSpace(code)) {
      effects.consume(code);
      return completeAttributeNameAfter;
    }
    return completeAttributeNameBefore(code);
  }
  function completeAttributeValueBefore(code) {
    if (code === null || code === 60 || code === 61 || code === 62 || code === 96) {
      return nok(code);
    }
    if (code === 34 || code === 39) {
      effects.consume(code);
      markerB = code;
      return completeAttributeValueQuoted;
    }
    if (markdownSpace(code)) {
      effects.consume(code);
      return completeAttributeValueBefore;
    }
    return completeAttributeValueUnquoted(code);
  }
  function completeAttributeValueQuoted(code) {
    if (code === markerB) {
      effects.consume(code);
      markerB = null;
      return completeAttributeValueQuotedAfter;
    }
    if (code === null || markdownLineEnding(code)) {
      return nok(code);
    }
    effects.consume(code);
    return completeAttributeValueQuoted;
  }
  function completeAttributeValueUnquoted(code) {
    if (code === null || code === 34 || code === 39 || code === 47 || code === 60 || code === 61 || code === 62 || code === 96 || markdownLineEndingOrSpace(code)) {
      return completeAttributeNameAfter(code);
    }
    effects.consume(code);
    return completeAttributeValueUnquoted;
  }
  function completeAttributeValueQuotedAfter(code) {
    if (code === 47 || code === 62 || markdownSpace(code)) {
      return completeAttributeNameBefore(code);
    }
    return nok(code);
  }
  function completeEnd(code) {
    if (code === 62) {
      effects.consume(code);
      return completeAfter;
    }
    return nok(code);
  }
  function completeAfter(code) {
    if (code === null || markdownLineEnding(code)) {
      return continuation(code);
    }
    if (markdownSpace(code)) {
      effects.consume(code);
      return completeAfter;
    }
    return nok(code);
  }
  function continuation(code) {
    if (code === 45 && marker === 2) {
      effects.consume(code);
      return continuationCommentInside;
    }
    if (code === 60 && marker === 1) {
      effects.consume(code);
      return continuationRawTagOpen;
    }
    if (code === 62 && marker === 4) {
      effects.consume(code);
      return continuationClose;
    }
    if (code === 63 && marker === 3) {
      effects.consume(code);
      return continuationDeclarationInside;
    }
    if (code === 93 && marker === 5) {
      effects.consume(code);
      return continuationCdataInside;
    }
    if (markdownLineEnding(code) && (marker === 6 || marker === 7)) {
      effects.exit("htmlFlowData");
      return effects.check(blankLineBefore, continuationAfter, continuationStart)(code);
    }
    if (code === null || markdownLineEnding(code)) {
      effects.exit("htmlFlowData");
      return continuationStart(code);
    }
    effects.consume(code);
    return continuation;
  }
  function continuationStart(code) {
    return effects.check(nonLazyContinuation, continuationStartNonLazy, continuationAfter)(code);
  }
  function continuationStartNonLazy(code) {
    effects.enter("lineEnding");
    effects.consume(code);
    effects.exit("lineEnding");
    return continuationBefore;
  }
  function continuationBefore(code) {
    if (code === null || markdownLineEnding(code)) {
      return continuationStart(code);
    }
    effects.enter("htmlFlowData");
    return continuation(code);
  }
  function continuationCommentInside(code) {
    if (code === 45) {
      effects.consume(code);
      return continuationDeclarationInside;
    }
    return continuation(code);
  }
  function continuationRawTagOpen(code) {
    if (code === 47) {
      effects.consume(code);
      buffer = "";
      return continuationRawEndTag;
    }
    return continuation(code);
  }
  function continuationRawEndTag(code) {
    if (code === 62) {
      const name = buffer.toLowerCase();
      if (htmlRawNames.includes(name)) {
        effects.consume(code);
        return continuationClose;
      }
      return continuation(code);
    }
    if (asciiAlpha(code) && buffer.length < 8) {
      effects.consume(code);
      buffer += String.fromCharCode(code);
      return continuationRawEndTag;
    }
    return continuation(code);
  }
  function continuationCdataInside(code) {
    if (code === 93) {
      effects.consume(code);
      return continuationDeclarationInside;
    }
    return continuation(code);
  }
  function continuationDeclarationInside(code) {
    if (code === 62) {
      effects.consume(code);
      return continuationClose;
    }
    if (code === 45 && marker === 2) {
      effects.consume(code);
      return continuationDeclarationInside;
    }
    return continuation(code);
  }
  function continuationClose(code) {
    if (code === null || markdownLineEnding(code)) {
      effects.exit("htmlFlowData");
      return continuationAfter(code);
    }
    effects.consume(code);
    return continuationClose;
  }
  function continuationAfter(code) {
    effects.exit("htmlFlow");
    return ok(code);
  }
}
function tokenizeBlankLineBefore(effects, ok, nok) {
  return start;
  function start(code) {
    effects.enter("lineEnding");
    effects.consume(code);
    effects.exit("lineEnding");
    return effects.attempt(blankLine, ok, nok);
  }
}
// node_modules/micromark-core-commonmark/lib/html-text.js
var htmlText = {
  name: "htmlText",
  tokenize: tokenizeHtmlText
};
function tokenizeHtmlText(effects, ok, nok) {
  const self2 = this;
  let marker;
  let index;
  let returnState;
  return start;
  function start(code) {
    effects.enter("htmlText");
    effects.enter("htmlTextData");
    effects.consume(code);
    return open;
  }
  function open(code) {
    if (code === 33) {
      effects.consume(code);
      return declarationOpen;
    }
    if (code === 47) {
      effects.consume(code);
      return tagCloseStart;
    }
    if (code === 63) {
      effects.consume(code);
      return instruction;
    }
    if (asciiAlpha(code)) {
      effects.consume(code);
      return tagOpen;
    }
    return nok(code);
  }
  function declarationOpen(code) {
    if (code === 45) {
      effects.consume(code);
      return commentOpenInside;
    }
    if (code === 91) {
      effects.consume(code);
      index = 0;
      return cdataOpenInside;
    }
    if (asciiAlpha(code)) {
      effects.consume(code);
      return declaration;
    }
    return nok(code);
  }
  function commentOpenInside(code) {
    if (code === 45) {
      effects.consume(code);
      return commentEnd;
    }
    return nok(code);
  }
  function comment(code) {
    if (code === null) {
      return nok(code);
    }
    if (code === 45) {
      effects.consume(code);
      return commentClose;
    }
    if (markdownLineEnding(code)) {
      returnState = comment;
      return lineEndingBefore(code);
    }
    effects.consume(code);
    return comment;
  }
  function commentClose(code) {
    if (code === 45) {
      effects.consume(code);
      return commentEnd;
    }
    return comment(code);
  }
  function commentEnd(code) {
    return code === 62 ? end(code) : code === 45 ? commentClose(code) : comment(code);
  }
  function cdataOpenInside(code) {
    const value = "CDATA[";
    if (code === value.charCodeAt(index++)) {
      effects.consume(code);
      return index === value.length ? cdata : cdataOpenInside;
    }
    return nok(code);
  }
  function cdata(code) {
    if (code === null) {
      return nok(code);
    }
    if (code === 93) {
      effects.consume(code);
      return cdataClose;
    }
    if (markdownLineEnding(code)) {
      returnState = cdata;
      return lineEndingBefore(code);
    }
    effects.consume(code);
    return cdata;
  }
  function cdataClose(code) {
    if (code === 93) {
      effects.consume(code);
      return cdataEnd;
    }
    return cdata(code);
  }
  function cdataEnd(code) {
    if (code === 62) {
      return end(code);
    }
    if (code === 93) {
      effects.consume(code);
      return cdataEnd;
    }
    return cdata(code);
  }
  function declaration(code) {
    if (code === null || code === 62) {
      return end(code);
    }
    if (markdownLineEnding(code)) {
      returnState = declaration;
      return lineEndingBefore(code);
    }
    effects.consume(code);
    return declaration;
  }
  function instruction(code) {
    if (code === null) {
      return nok(code);
    }
    if (code === 63) {
      effects.consume(code);
      return instructionClose;
    }
    if (markdownLineEnding(code)) {
      returnState = instruction;
      return lineEndingBefore(code);
    }
    effects.consume(code);
    return instruction;
  }
  function instructionClose(code) {
    return code === 62 ? end(code) : instruction(code);
  }
  function tagCloseStart(code) {
    if (asciiAlpha(code)) {
      effects.consume(code);
      return tagClose;
    }
    return nok(code);
  }
  function tagClose(code) {
    if (code === 45 || asciiAlphanumeric(code)) {
      effects.consume(code);
      return tagClose;
    }
    return tagCloseBetween(code);
  }
  function tagCloseBetween(code) {
    if (markdownLineEnding(code)) {
      returnState = tagCloseBetween;
      return lineEndingBefore(code);
    }
    if (markdownSpace(code)) {
      effects.consume(code);
      return tagCloseBetween;
    }
    return end(code);
  }
  function tagOpen(code) {
    if (code === 45 || asciiAlphanumeric(code)) {
      effects.consume(code);
      return tagOpen;
    }
    if (code === 47 || code === 62 || markdownLineEndingOrSpace(code)) {
      return tagOpenBetween(code);
    }
    return nok(code);
  }
  function tagOpenBetween(code) {
    if (code === 47) {
      effects.consume(code);
      return end;
    }
    if (code === 58 || code === 95 || asciiAlpha(code)) {
      effects.consume(code);
      return tagOpenAttributeName;
    }
    if (markdownLineEnding(code)) {
      returnState = tagOpenBetween;
      return lineEndingBefore(code);
    }
    if (markdownSpace(code)) {
      effects.consume(code);
      return tagOpenBetween;
    }
    return end(code);
  }
  function tagOpenAttributeName(code) {
    if (code === 45 || code === 46 || code === 58 || code === 95 || asciiAlphanumeric(code)) {
      effects.consume(code);
      return tagOpenAttributeName;
    }
    return tagOpenAttributeNameAfter(code);
  }
  function tagOpenAttributeNameAfter(code) {
    if (code === 61) {
      effects.consume(code);
      return tagOpenAttributeValueBefore;
    }
    if (markdownLineEnding(code)) {
      returnState = tagOpenAttributeNameAfter;
      return lineEndingBefore(code);
    }
    if (markdownSpace(code)) {
      effects.consume(code);
      return tagOpenAttributeNameAfter;
    }
    return tagOpenBetween(code);
  }
  function tagOpenAttributeValueBefore(code) {
    if (code === null || code === 60 || code === 61 || code === 62 || code === 96) {
      return nok(code);
    }
    if (code === 34 || code === 39) {
      effects.consume(code);
      marker = code;
      return tagOpenAttributeValueQuoted;
    }
    if (markdownLineEnding(code)) {
      returnState = tagOpenAttributeValueBefore;
      return lineEndingBefore(code);
    }
    if (markdownSpace(code)) {
      effects.consume(code);
      return tagOpenAttributeValueBefore;
    }
    effects.consume(code);
    return tagOpenAttributeValueUnquoted;
  }
  function tagOpenAttributeValueQuoted(code) {
    if (code === marker) {
      effects.consume(code);
      marker = undefined;
      return tagOpenAttributeValueQuotedAfter;
    }
    if (code === null) {
      return nok(code);
    }
    if (markdownLineEnding(code)) {
      returnState = tagOpenAttributeValueQuoted;
      return lineEndingBefore(code);
    }
    effects.consume(code);
    return tagOpenAttributeValueQuoted;
  }
  function tagOpenAttributeValueUnquoted(code) {
    if (code === null || code === 34 || code === 39 || code === 60 || code === 61 || code === 96) {
      return nok(code);
    }
    if (code === 47 || code === 62 || markdownLineEndingOrSpace(code)) {
      return tagOpenBetween(code);
    }
    effects.consume(code);
    return tagOpenAttributeValueUnquoted;
  }
  function tagOpenAttributeValueQuotedAfter(code) {
    if (code === 47 || code === 62 || markdownLineEndingOrSpace(code)) {
      return tagOpenBetween(code);
    }
    return nok(code);
  }
  function end(code) {
    if (code === 62) {
      effects.consume(code);
      effects.exit("htmlTextData");
      effects.exit("htmlText");
      return ok;
    }
    return nok(code);
  }
  function lineEndingBefore(code) {
    effects.exit("htmlTextData");
    effects.enter("lineEnding");
    effects.consume(code);
    effects.exit("lineEnding");
    return lineEndingAfter;
  }
  function lineEndingAfter(code) {
    return markdownSpace(code) ? factorySpace(effects, lineEndingAfterPrefix, "linePrefix", self2.parser.constructs.disable.null.includes("codeIndented") ? undefined : 4)(code) : lineEndingAfterPrefix(code);
  }
  function lineEndingAfterPrefix(code) {
    effects.enter("htmlTextData");
    return returnState(code);
  }
}
// node_modules/micromark-core-commonmark/lib/label-end.js
var labelEnd = {
  name: "labelEnd",
  resolveAll: resolveAllLabelEnd,
  resolveTo: resolveToLabelEnd,
  tokenize: tokenizeLabelEnd
};
var resourceConstruct = {
  tokenize: tokenizeResource
};
var referenceFullConstruct = {
  tokenize: tokenizeReferenceFull
};
var referenceCollapsedConstruct = {
  tokenize: tokenizeReferenceCollapsed
};
function resolveAllLabelEnd(events) {
  let index = -1;
  const newEvents = [];
  while (++index < events.length) {
    const token = events[index][1];
    newEvents.push(events[index]);
    if (token.type === "labelImage" || token.type === "labelLink" || token.type === "labelEnd") {
      const offset = token.type === "labelImage" ? 4 : 2;
      token.type = "data";
      index += offset;
    }
  }
  if (events.length !== newEvents.length) {
    splice(events, 0, events.length, newEvents);
  }
  return events;
}
function resolveToLabelEnd(events, context) {
  let index = events.length;
  let offset = 0;
  let open;
  let close;
  let media;
  while (index--) {
    const token = events[index][1];
    if (open) {
      if (token.type === "link" || token.type === "labelLink" && token._inactive) {
        break;
      }
      if (events[index][0] === "enter" && token.type === "labelLink") {
        token._inactive = true;
      }
    } else if (close) {
      if (events[index][0] === "enter" && (token.type === "labelImage" || token.type === "labelLink") && !token._balanced) {
        open = index;
        if (token.type !== "labelLink") {
          offset = 2;
          break;
        }
      }
    } else if (token.type === "labelEnd") {
      close = index;
    }
  }
  const group = {
    type: events[open][1].type === "labelLink" ? "link" : "image",
    start: {
      ...events[open][1].start
    },
    end: {
      ...events[events.length - 1][1].end
    }
  };
  const label = {
    type: "label",
    start: {
      ...events[open][1].start
    },
    end: {
      ...events[close][1].end
    }
  };
  const text = {
    type: "labelText",
    start: {
      ...events[open + offset + 2][1].end
    },
    end: {
      ...events[close - 2][1].start
    }
  };
  media = [["enter", group, context], ["enter", label, context]];
  media = push(media, events.slice(open + 1, open + offset + 3));
  media = push(media, [["enter", text, context]]);
  media = push(media, resolveAll(context.parser.constructs.insideSpan.null, events.slice(open + offset + 4, close - 3), context));
  media = push(media, [["exit", text, context], events[close - 2], events[close - 1], ["exit", label, context]]);
  media = push(media, events.slice(close + 1));
  media = push(media, [["exit", group, context]]);
  splice(events, open, events.length, media);
  return events;
}
function tokenizeLabelEnd(effects, ok, nok) {
  const self2 = this;
  const labelStarts = self2._labelStarts;
  let labelStart;
  let defined;
  if (labelStarts) {
    while (labelStarts.length > 0 && labelStarts[labelStarts.length - 1]._balanced) {
      labelStarts.pop();
    }
    labelStart = labelStarts[labelStarts.length - 1];
  }
  return start;
  function start(code) {
    if (!labelStart) {
      return nok(code);
    }
    if (labelStart._inactive) {
      return labelEndNok(code);
    }
    defined = self2.parser.defined.includes(normalizeIdentifier(self2.sliceSerialize({
      start: labelStart.end,
      end: self2.now()
    })));
    effects.enter("labelEnd");
    effects.enter("labelMarker");
    effects.consume(code);
    effects.exit("labelMarker");
    effects.exit("labelEnd");
    return after;
  }
  function after(code) {
    if (code === 40) {
      return effects.attempt(resourceConstruct, labelEndOk, defined ? labelEndOk : labelEndNok)(code);
    }
    if (code === 91) {
      return effects.attempt(referenceFullConstruct, labelEndOk, defined ? referenceNotFull : labelEndNok)(code);
    }
    return defined ? labelEndOk(code) : labelEndNok(code);
  }
  function referenceNotFull(code) {
    return effects.attempt(referenceCollapsedConstruct, labelEndOk, labelEndNok)(code);
  }
  function labelEndOk(code) {
    labelStarts.pop();
    return ok(code);
  }
  function labelEndNok(code) {
    labelStart._balanced = true;
    return nok(code);
  }
}
function tokenizeResource(effects, ok, nok) {
  return resourceStart;
  function resourceStart(code) {
    effects.enter("resource");
    effects.enter("resourceMarker");
    effects.consume(code);
    effects.exit("resourceMarker");
    return resourceBefore;
  }
  function resourceBefore(code) {
    return markdownLineEndingOrSpace(code) ? factoryWhitespace(effects, resourceOpen)(code) : resourceOpen(code);
  }
  function resourceOpen(code) {
    if (code === 41) {
      return resourceEnd(code);
    }
    return factoryDestination(effects, resourceDestinationAfter, resourceDestinationMissing, "resourceDestination", "resourceDestinationLiteral", "resourceDestinationLiteralMarker", "resourceDestinationRaw", "resourceDestinationString", 32)(code);
  }
  function resourceDestinationAfter(code) {
    return markdownLineEndingOrSpace(code) ? factoryWhitespace(effects, resourceBetween)(code) : resourceEnd(code);
  }
  function resourceDestinationMissing(code) {
    return nok(code);
  }
  function resourceBetween(code) {
    if (code === 34 || code === 39 || code === 40) {
      return factoryTitle(effects, resourceTitleAfter, nok, "resourceTitle", "resourceTitleMarker", "resourceTitleString")(code);
    }
    return resourceEnd(code);
  }
  function resourceTitleAfter(code) {
    return markdownLineEndingOrSpace(code) ? factoryWhitespace(effects, resourceEnd)(code) : resourceEnd(code);
  }
  function resourceEnd(code) {
    if (code === 41) {
      effects.enter("resourceMarker");
      effects.consume(code);
      effects.exit("resourceMarker");
      effects.exit("resource");
      return ok;
    }
    return nok(code);
  }
}
function tokenizeReferenceFull(effects, ok, nok) {
  const self2 = this;
  return referenceFull;
  function referenceFull(code) {
    return factoryLabel.call(self2, effects, referenceFullAfter, referenceFullMissing, "reference", "referenceMarker", "referenceString")(code);
  }
  function referenceFullAfter(code) {
    return self2.parser.defined.includes(normalizeIdentifier(self2.sliceSerialize(self2.events[self2.events.length - 1][1]).slice(1, -1))) ? ok(code) : nok(code);
  }
  function referenceFullMissing(code) {
    return nok(code);
  }
}
function tokenizeReferenceCollapsed(effects, ok, nok) {
  return referenceCollapsedStart;
  function referenceCollapsedStart(code) {
    effects.enter("reference");
    effects.enter("referenceMarker");
    effects.consume(code);
    effects.exit("referenceMarker");
    return referenceCollapsedOpen;
  }
  function referenceCollapsedOpen(code) {
    if (code === 93) {
      effects.enter("referenceMarker");
      effects.consume(code);
      effects.exit("referenceMarker");
      effects.exit("reference");
      return ok;
    }
    return nok(code);
  }
}
// node_modules/micromark-core-commonmark/lib/label-start-image.js
var labelStartImage = {
  name: "labelStartImage",
  resolveAll: labelEnd.resolveAll,
  tokenize: tokenizeLabelStartImage
};
function tokenizeLabelStartImage(effects, ok, nok) {
  const self2 = this;
  let labelImage;
  return start;
  function start(code) {
    effects.enter("labelImage");
    effects.enter("labelImageMarker");
    effects.consume(code);
    effects.exit("labelImageMarker");
    return open;
  }
  function open(code) {
    if (code === 91) {
      effects.enter("labelMarker");
      effects.consume(code);
      effects.exit("labelMarker");
      labelImage = effects.exit("labelImage");
      return after;
    }
    return nok(code);
  }
  function after(code) {
    if (code === 94 && "_hiddenFootnoteSupport" in self2.parser.constructs) {
      return nok(code);
    }
    self2._labelStarts = self2._labelStarts || [];
    self2._labelStarts.push(labelImage);
    return ok(code);
  }
}
// node_modules/micromark-core-commonmark/lib/label-start-link.js
var labelStartLink = {
  name: "labelStartLink",
  resolveAll: labelEnd.resolveAll,
  tokenize: tokenizeLabelStartLink
};
function tokenizeLabelStartLink(effects, ok, nok) {
  const self2 = this;
  let labelLink;
  return start;
  function start(code) {
    effects.enter("labelLink");
    effects.enter("labelMarker");
    effects.consume(code);
    effects.exit("labelMarker");
    labelLink = effects.exit("labelLink");
    return after;
  }
  function after(code) {
    if (code === 94 && "_hiddenFootnoteSupport" in self2.parser.constructs) {
      return nok(code);
    }
    self2._labelStarts = self2._labelStarts || [];
    self2._labelStarts.push(labelLink);
    return ok(code);
  }
}
// node_modules/micromark-core-commonmark/lib/line-ending.js
var lineEnding = {
  name: "lineEnding",
  tokenize: tokenizeLineEnding
};
function tokenizeLineEnding(effects, ok) {
  return start;
  function start(code) {
    effects.enter("lineEnding");
    effects.consume(code);
    effects.exit("lineEnding");
    return factorySpace(effects, ok, "linePrefix");
  }
}
// node_modules/micromark-core-commonmark/lib/thematic-break.js
var thematicBreak = {
  name: "thematicBreak",
  tokenize: tokenizeThematicBreak
};
function tokenizeThematicBreak(effects, ok, nok) {
  let size = 0;
  let marker;
  return start;
  function start(code) {
    effects.enter("thematicBreak");
    return before(code);
  }
  function before(code) {
    marker = code;
    return atBreak(code);
  }
  function atBreak(code) {
    if (code === marker) {
      effects.enter("thematicBreakSequence");
      return sequence(code);
    }
    if (size >= 3 && (code === null || markdownLineEnding(code))) {
      effects.exit("thematicBreak");
      return ok(code);
    }
    return nok(code);
  }
  function sequence(code) {
    if (code === marker) {
      effects.consume(code);
      size++;
      return sequence;
    }
    effects.exit("thematicBreakSequence");
    return markdownSpace(code) ? factorySpace(effects, atBreak, "whitespace")(code) : atBreak(code);
  }
}

// node_modules/micromark-core-commonmark/lib/list.js
var list2 = {
  continuation: {
    tokenize: tokenizeListContinuation
  },
  exit: tokenizeListEnd,
  name: "list",
  tokenize: tokenizeListStart
};
var listItemPrefixWhitespaceConstruct = {
  partial: true,
  tokenize: tokenizeListItemPrefixWhitespace
};
var indentConstruct = {
  partial: true,
  tokenize: tokenizeIndent
};
function tokenizeListStart(effects, ok, nok) {
  const self2 = this;
  const tail = self2.events[self2.events.length - 1];
  let initialSize = tail && tail[1].type === "linePrefix" ? tail[2].sliceSerialize(tail[1], true).length : 0;
  let size = 0;
  return start;
  function start(code) {
    const kind = self2.containerState.type || (code === 42 || code === 43 || code === 45 ? "listUnordered" : "listOrdered");
    if (kind === "listUnordered" ? !self2.containerState.marker || code === self2.containerState.marker : asciiDigit(code)) {
      if (!self2.containerState.type) {
        self2.containerState.type = kind;
        effects.enter(kind, {
          _container: true
        });
      }
      if (kind === "listUnordered") {
        effects.enter("listItemPrefix");
        return code === 42 || code === 45 ? effects.check(thematicBreak, nok, atMarker)(code) : atMarker(code);
      }
      if (!self2.interrupt || code === 49) {
        effects.enter("listItemPrefix");
        effects.enter("listItemValue");
        return inside(code);
      }
    }
    return nok(code);
  }
  function inside(code) {
    if (asciiDigit(code) && ++size < 10) {
      effects.consume(code);
      return inside;
    }
    if ((!self2.interrupt || size < 2) && (self2.containerState.marker ? code === self2.containerState.marker : code === 41 || code === 46)) {
      effects.exit("listItemValue");
      return atMarker(code);
    }
    return nok(code);
  }
  function atMarker(code) {
    effects.enter("listItemMarker");
    effects.consume(code);
    effects.exit("listItemMarker");
    self2.containerState.marker = self2.containerState.marker || code;
    return effects.check(blankLine, self2.interrupt ? nok : onBlank, effects.attempt(listItemPrefixWhitespaceConstruct, endOfPrefix, otherPrefix));
  }
  function onBlank(code) {
    self2.containerState.initialBlankLine = true;
    initialSize++;
    return endOfPrefix(code);
  }
  function otherPrefix(code) {
    if (markdownSpace(code)) {
      effects.enter("listItemPrefixWhitespace");
      effects.consume(code);
      effects.exit("listItemPrefixWhitespace");
      return endOfPrefix;
    }
    return nok(code);
  }
  function endOfPrefix(code) {
    self2.containerState.size = initialSize + self2.sliceSerialize(effects.exit("listItemPrefix"), true).length;
    return ok(code);
  }
}
function tokenizeListContinuation(effects, ok, nok) {
  const self2 = this;
  self2.containerState._closeFlow = undefined;
  return effects.check(blankLine, onBlank, notBlank);
  function onBlank(code) {
    self2.containerState.furtherBlankLines = self2.containerState.furtherBlankLines || self2.containerState.initialBlankLine;
    return factorySpace(effects, ok, "listItemIndent", self2.containerState.size + 1)(code);
  }
  function notBlank(code) {
    if (self2.containerState.furtherBlankLines || !markdownSpace(code)) {
      self2.containerState.furtherBlankLines = undefined;
      self2.containerState.initialBlankLine = undefined;
      return notInCurrentItem(code);
    }
    self2.containerState.furtherBlankLines = undefined;
    self2.containerState.initialBlankLine = undefined;
    return effects.attempt(indentConstruct, ok, notInCurrentItem)(code);
  }
  function notInCurrentItem(code) {
    self2.containerState._closeFlow = true;
    self2.interrupt = undefined;
    return factorySpace(effects, effects.attempt(list2, ok, nok), "linePrefix", self2.parser.constructs.disable.null.includes("codeIndented") ? undefined : 4)(code);
  }
}
function tokenizeIndent(effects, ok, nok) {
  const self2 = this;
  return factorySpace(effects, afterPrefix, "listItemIndent", self2.containerState.size + 1);
  function afterPrefix(code) {
    const tail = self2.events[self2.events.length - 1];
    return tail && tail[1].type === "listItemIndent" && tail[2].sliceSerialize(tail[1], true).length === self2.containerState.size ? ok(code) : nok(code);
  }
}
function tokenizeListEnd(effects) {
  effects.exit(this.containerState.type);
}
function tokenizeListItemPrefixWhitespace(effects, ok, nok) {
  const self2 = this;
  return factorySpace(effects, afterPrefix, "listItemPrefixWhitespace", self2.parser.constructs.disable.null.includes("codeIndented") ? undefined : 4 + 1);
  function afterPrefix(code) {
    const tail = self2.events[self2.events.length - 1];
    return !markdownSpace(code) && tail && tail[1].type === "listItemPrefixWhitespace" ? ok(code) : nok(code);
  }
}
// node_modules/micromark-core-commonmark/lib/setext-underline.js
var setextUnderline = {
  name: "setextUnderline",
  resolveTo: resolveToSetextUnderline,
  tokenize: tokenizeSetextUnderline
};
function resolveToSetextUnderline(events, context) {
  const editMap = new EditMap;
  let index = events.length;
  let content;
  let text;
  let definition;
  while (index--) {
    if (events[index][0] === "enter") {
      if (events[index][1].type === "content") {
        content = index;
        break;
      }
      if (events[index][1].type === "paragraph") {
        text = index;
      }
    } else {
      if (events[index][1].type === "content") {
        editMap.add(index, 1, []);
      }
      if (!definition && events[index][1].type === "definition") {
        definition = index;
      }
    }
  }
  const heading = {
    type: "setextHeading",
    start: {
      ...events[content][1].start
    },
    end: {
      ...events[events.length - 1][1].end
    }
  };
  events[text][1].type = "setextHeadingText";
  if (definition) {
    editMap.add(text, 0, [["enter", heading, context]]);
    editMap.add(definition + 1, 0, [["exit", events[content][1], context]]);
    events[content][1].end = {
      ...events[definition][1].end
    };
  } else {
    events[content][1] = heading;
  }
  editMap.add(events.length, 0, [["exit", heading, context]]);
  editMap.consume(events);
  return events;
}
function tokenizeSetextUnderline(effects, ok, nok) {
  const self2 = this;
  let marker;
  return start;
  function start(code) {
    let index = self2.events.length;
    let paragraph;
    while (index--) {
      if (self2.events[index][1].type !== "lineEnding" && self2.events[index][1].type !== "linePrefix" && self2.events[index][1].type !== "content") {
        paragraph = self2.events[index][1].type === "paragraph";
        break;
      }
    }
    if (!self2.parser.lazy[self2.now().line] && (self2.interrupt || paragraph)) {
      effects.enter("setextHeadingLine");
      marker = code;
      return before(code);
    }
    return nok(code);
  }
  function before(code) {
    effects.enter("setextHeadingLineSequence");
    return inside(code);
  }
  function inside(code) {
    if (code === marker) {
      effects.consume(code);
      return inside;
    }
    effects.exit("setextHeadingLineSequence");
    return markdownSpace(code) ? factorySpace(effects, after, "lineSuffix")(code) : after(code);
  }
  function after(code) {
    if (code === null || markdownLineEnding(code)) {
      effects.exit("setextHeadingLine");
      return ok(code);
    }
    return nok(code);
  }
}
// node_modules/micromark/lib/initialize/flow.js
var flow = {
  tokenize: initializeFlow
};
function initializeFlow(effects) {
  const self2 = this;
  const initial = effects.attempt(blankLine, atBlankEnding, effects.attempt(this.parser.constructs.flowInitial, afterConstruct, factorySpace(effects, effects.attempt(this.parser.constructs.flow, afterConstruct, effects.attempt(content2, afterConstruct)), "linePrefix")));
  return initial;
  function atBlankEnding(code) {
    if (code === null) {
      effects.consume(code);
      return;
    }
    effects.enter("lineEndingBlank");
    effects.consume(code);
    effects.exit("lineEndingBlank");
    self2.currentConstruct = undefined;
    return initial;
  }
  function afterConstruct(code) {
    if (code === null) {
      effects.consume(code);
      return;
    }
    effects.enter("lineEnding");
    effects.consume(code);
    effects.exit("lineEnding");
    self2.currentConstruct = undefined;
    return initial;
  }
}

// node_modules/micromark/lib/initialize/text.js
var resolver = {
  resolveAll: createResolver()
};
var string = initializeFactory("string");
var text3 = initializeFactory("text");
function initializeFactory(field) {
  return {
    resolveAll: createResolver(field === "text" ? resolveAllLineSuffixes : undefined),
    tokenize: initializeText
  };
  function initializeText(effects) {
    const self2 = this;
    const constructs = this.parser.constructs[field];
    const text = effects.attempt(constructs, start, notText);
    return start;
    function start(code) {
      return atBreak(code) ? text(code) : notText(code);
    }
    function notText(code) {
      if (code === null) {
        effects.consume(code);
        return;
      }
      effects.enter("data");
      effects.consume(code);
      return data;
    }
    function data(code) {
      if (atBreak(code)) {
        effects.exit("data");
        return text(code);
      }
      effects.consume(code);
      return data;
    }
    function atBreak(code) {
      if (code === null) {
        return true;
      }
      const list = constructs[code];
      let index = -1;
      if (list) {
        while (++index < list.length) {
          const item = list[index];
          if (!item.previous || item.previous.call(self2, self2.previous)) {
            return true;
          }
        }
      }
      return false;
    }
  }
}
function createResolver(extraResolver) {
  return resolveAllText;
  function resolveAllText(events, context) {
    let index = -1;
    let enter;
    while (++index <= events.length) {
      if (enter === undefined) {
        if (events[index] && events[index][1].type === "data") {
          enter = index;
          index++;
        }
      } else if (!events[index] || events[index][1].type !== "data") {
        if (index !== enter + 2) {
          events[enter][1].end = events[index - 1][1].end;
          events.splice(enter + 2, index - enter - 2);
          index = enter + 2;
        }
        enter = undefined;
      }
    }
    return extraResolver ? extraResolver(events, context) : events;
  }
}
function resolveAllLineSuffixes(events, context) {
  const editMap = new EditMap;
  let eventIndex = 0;
  while (++eventIndex <= events.length) {
    if ((eventIndex === events.length || events[eventIndex][1].type === "lineEnding") && events[eventIndex - 1][1].type === "data") {
      const data = events[eventIndex - 1][1];
      const chunks = context.sliceStream(data);
      let index = chunks.length;
      let bufferIndex = -1;
      let size = 0;
      let tabs;
      while (index--) {
        const chunk = chunks[index];
        if (typeof chunk === "string") {
          bufferIndex = chunk.length;
          while (chunk.charCodeAt(bufferIndex - 1) === 32) {
            size++;
            bufferIndex--;
          }
          if (bufferIndex) {
            break;
          }
          bufferIndex = -1;
        } else if (chunk === -2) {
          tabs = true;
          size++;
        } else if (chunk === -1) {} else {
          index++;
          break;
        }
      }
      if (context._contentTypeTextTrailing && eventIndex === events.length) {
        size = 0;
      }
      if (size) {
        const token = {
          type: eventIndex === events.length || tabs || size < 2 ? "lineSuffix" : "hardBreakTrailing",
          start: {
            _bufferIndex: index ? bufferIndex : data.start._bufferIndex + bufferIndex,
            _index: data.start._index + index,
            line: data.end.line,
            column: data.end.column - size,
            offset: data.end.offset - size
          },
          end: {
            ...data.end
          }
        };
        data.end = {
          ...token.start
        };
        if (data.start.offset === data.end.offset) {
          Object.assign(data, token);
        } else {
          editMap.add(eventIndex, 0, [["enter", token, context], ["exit", token, context]]);
        }
      }
      eventIndex++;
    }
  }
  editMap.consume(events);
  return events;
}

// node_modules/micromark/lib/constructs.js
var document3 = {
  [42]: list2,
  [43]: list2,
  [45]: list2,
  [48]: list2,
  [49]: list2,
  [50]: list2,
  [51]: list2,
  [52]: list2,
  [53]: list2,
  [54]: list2,
  [55]: list2,
  [56]: list2,
  [57]: list2,
  [62]: blockQuote
};
var contentInitial = {
  [91]: definition
};
var flowInitial = {
  [-2]: codeIndented,
  [-1]: codeIndented,
  [32]: codeIndented
};
var flow2 = {
  [35]: headingAtx,
  [42]: thematicBreak,
  [45]: [setextUnderline, thematicBreak],
  [60]: htmlFlow,
  [61]: setextUnderline,
  [95]: thematicBreak,
  [96]: codeFenced,
  [126]: codeFenced
};
var string2 = {
  [38]: characterReference,
  [92]: characterEscape
};
var text4 = {
  [-5]: lineEnding,
  [-4]: lineEnding,
  [-3]: lineEnding,
  [33]: labelStartImage,
  [38]: characterReference,
  [42]: attention,
  [60]: [autolink, htmlText],
  [91]: labelStartLink,
  [92]: [hardBreakEscape, characterEscape],
  [93]: labelEnd,
  [95]: attention,
  [96]: codeText
};
var insideSpan = {
  null: [attention, resolver]
};
var attentionMarkers = {
  null: [42, 95]
};
var disable = {
  null: []
};

// node_modules/micromark/lib/create-tokenizer.js
function createTokenizer(parser, initialize, from) {
  let point = {
    _bufferIndex: -1,
    _index: 0,
    line: from && from.line || 1,
    column: from && from.column || 1,
    offset: from && from.offset || 0
  };
  const columnStart = {};
  const resolveAllConstructs = [];
  let chunks = [];
  let stack = [];
  let consumed = true;
  const effects = {
    attempt: constructFactory(onsuccessfulconstruct),
    check: constructFactory(onsuccessfulcheck),
    consume,
    enter,
    exit,
    interrupt: constructFactory(onsuccessfulcheck, {
      interrupt: true
    })
  };
  const context = {
    code: null,
    containerState: {},
    defineSkip,
    events: [],
    now,
    parser,
    previous: null,
    sliceSerialize,
    sliceStream,
    write
  };
  let state = initialize.tokenize.call(context, effects);
  let expectedCode;
  if (initialize.resolveAll) {
    resolveAllConstructs.push(initialize);
  }
  return context;
  function write(slice) {
    chunks = push(chunks, slice);
    main();
    if (chunks[chunks.length - 1] !== null) {
      return [];
    }
    addResult(initialize, 0);
    context.events = resolveAll(resolveAllConstructs, context.events, context);
    return context.events;
  }
  function sliceSerialize(token, expandTabs) {
    return serializeChunks(sliceStream(token), expandTabs);
  }
  function sliceStream(token) {
    return sliceChunks(chunks, token);
  }
  function now() {
    const {
      _bufferIndex,
      _index,
      line,
      column,
      offset
    } = point;
    return {
      _bufferIndex,
      _index,
      line,
      column,
      offset
    };
  }
  function defineSkip(value) {
    columnStart[value.line] = value.column;
    accountForPotentialSkip();
  }
  function main() {
    while (point._index < chunks.length) {
      const chunk = chunks[point._index];
      if (typeof chunk === "string") {
        const chunkIndex = point._index;
        if (point._bufferIndex < 0) {
          point._bufferIndex = 0;
        }
        while (point._index === chunkIndex && point._bufferIndex < chunk.length) {
          go(chunk.charCodeAt(point._bufferIndex));
        }
      } else {
        go(chunk);
      }
    }
  }
  function go(code) {
    consumed = undefined;
    expectedCode = code;
    state = state(code);
  }
  function consume(code) {
    if (markdownLineEnding(code)) {
      point.line++;
      point.column = 1;
      point.offset += code === -3 ? 2 : 1;
      accountForPotentialSkip();
    } else if (code !== -1) {
      point.column++;
      point.offset++;
    }
    if (point._bufferIndex < 0) {
      point._index++;
    } else {
      point._bufferIndex++;
      if (point._bufferIndex === chunks[point._index].length) {
        point._bufferIndex = -1;
        point._index++;
      }
    }
    context.previous = code;
    consumed = true;
  }
  function enter(type, fields) {
    const token = fields || {};
    token.type = type;
    token.start = now();
    context.events.push(["enter", token, context]);
    stack.push(token);
    return token;
  }
  function exit(type) {
    const token = stack.pop();
    token.end = now();
    context.events.push(["exit", token, context]);
    return token;
  }
  function onsuccessfulconstruct(construct, info) {
    addResult(construct, info.from);
  }
  function onsuccessfulcheck(_, info) {
    info.restore();
  }
  function constructFactory(onreturn, fields) {
    return hook;
    function hook(constructs, returnState, bogusState) {
      let listOfConstructs;
      let constructIndex;
      let currentConstruct;
      let info;
      return Array.isArray(constructs) ? handleListOfConstructs(constructs) : ("tokenize" in constructs) ? handleListOfConstructs([constructs]) : handleMapOfConstructs(constructs);
      function handleMapOfConstructs(map) {
        return start;
        function start(code) {
          const left = code !== null && map[code];
          const all = code !== null && map.null;
          const list = [
            ...Array.isArray(left) ? left : left ? [left] : [],
            ...Array.isArray(all) ? all : all ? [all] : []
          ];
          return handleListOfConstructs(list)(code);
        }
      }
      function handleListOfConstructs(list) {
        listOfConstructs = list;
        constructIndex = 0;
        if (list.length === 0) {
          return bogusState;
        }
        return handleConstruct(list[constructIndex]);
      }
      function handleConstruct(construct) {
        return start;
        function start(code) {
          info = store();
          currentConstruct = construct;
          if (!construct.partial) {
            context.currentConstruct = construct;
          }
          if (construct.name && context.parser.constructs.disable.null.includes(construct.name)) {
            return nok(code);
          }
          return construct.tokenize.call(fields ? Object.assign(Object.create(context), fields) : context, effects, ok, nok)(code);
        }
      }
      function ok(code) {
        consumed = true;
        onreturn(currentConstruct, info);
        return returnState;
      }
      function nok(code) {
        consumed = true;
        info.restore();
        if (++constructIndex < listOfConstructs.length) {
          return handleConstruct(listOfConstructs[constructIndex]);
        }
        return bogusState;
      }
    }
  }
  function addResult(construct, from) {
    if (construct.resolveAll && !resolveAllConstructs.includes(construct)) {
      resolveAllConstructs.push(construct);
    }
    if (construct.resolve) {
      splice(context.events, from, context.events.length - from, construct.resolve(context.events.slice(from), context));
    }
    if (construct.resolveTo) {
      context.events = construct.resolveTo(context.events, context);
    }
  }
  function store() {
    const startPoint = now();
    const startPrevious = context.previous;
    const startCurrentConstruct = context.currentConstruct;
    const startEventsIndex = context.events.length;
    const startStack = Array.from(stack);
    return {
      from: startEventsIndex,
      restore
    };
    function restore() {
      point = startPoint;
      context.previous = startPrevious;
      context.currentConstruct = startCurrentConstruct;
      context.events.length = startEventsIndex;
      stack = startStack;
      accountForPotentialSkip();
    }
  }
  function accountForPotentialSkip() {
    if (point.line in columnStart && point.column < 2) {
      point.column = columnStart[point.line];
      point.offset += columnStart[point.line] - 1;
    }
  }
}
function sliceChunks(chunks, token) {
  const startIndex = token.start._index;
  const startBufferIndex = token.start._bufferIndex;
  const endIndex = token.end._index;
  const endBufferIndex = token.end._bufferIndex;
  let view;
  if (startIndex === endIndex) {
    view = [chunks[startIndex].slice(startBufferIndex, endBufferIndex)];
  } else {
    view = chunks.slice(startIndex, endIndex);
    if (startBufferIndex > -1) {
      const head = view[0];
      if (typeof head === "string") {
        view[0] = head.slice(startBufferIndex);
      } else {
        view.shift();
      }
    }
    if (endBufferIndex > 0) {
      view.push(chunks[endIndex].slice(0, endBufferIndex));
    }
  }
  return view;
}
function serializeChunks(chunks, expandTabs) {
  let index = -1;
  const result = [];
  let atTab;
  while (++index < chunks.length) {
    const chunk = chunks[index];
    let value;
    if (typeof chunk === "string") {
      value = chunk;
    } else {
      switch (chunk) {
        case -5: {
          value = "\r";
          break;
        }
        case -4: {
          value = `
`;
          break;
        }
        case -3: {
          value = "\r" + `
`;
          break;
        }
        case -2: {
          value = expandTabs ? " " : "\t";
          break;
        }
        case -1: {
          if (!expandTabs && atTab) {
            continue;
          }
          value = " ";
          break;
        }
        default: {
          value = String.fromCharCode(chunk);
        }
      }
    }
    atTab = chunk === -2;
    result.push(value);
  }
  return result.join("");
}

// node_modules/micromark/lib/parse.js
function parse(options) {
  const settings = options || {};
  const constructs = combineExtensions([exports_constructs, ...settings.extensions || []]);
  const parser = {
    constructs,
    content: create(content),
    defined: [],
    document: create(document2),
    flow: create(flow),
    lazy: {},
    string: create(string),
    text: create(text3)
  };
  return parser;
  function create(initial) {
    return creator;
    function creator(from) {
      return createTokenizer(parser, initial, from);
    }
  }
}

// node_modules/micromark/lib/postprocess.js
function postprocess(events) {
  while (!subtokenize(events)) {}
  return events;
}

// node_modules/micromark/lib/preprocess.js
var search = /[\0\t\n\r]/g;
function preprocess() {
  let column = 1;
  let buffer = "";
  let start = true;
  let atCarriageReturn;
  return preprocessor;
  function preprocessor(value, encoding, end) {
    value = buffer + (typeof value === "string" ? value.toString() : new TextDecoder(encoding || undefined).decode(value));
    const chunks = [];
    let startPosition = 0;
    buffer = "";
    if (start) {
      if (value.charCodeAt(0) === 65279) {
        startPosition++;
      }
      start = undefined;
    }
    while (startPosition < value.length) {
      search.lastIndex = startPosition;
      const match = search.exec(value);
      const endPosition = match && match.index !== undefined ? match.index : value.length;
      const code = value.charCodeAt(endPosition);
      if (!match) {
        buffer = value.slice(startPosition);
        break;
      }
      if (code === 10 && startPosition === endPosition && atCarriageReturn) {
        chunks.push(-3);
        atCarriageReturn = undefined;
      } else {
        if (atCarriageReturn) {
          chunks.push(-5);
          atCarriageReturn = undefined;
        }
        if (startPosition < endPosition) {
          chunks.push(value.slice(startPosition, endPosition));
          column += endPosition - startPosition;
        }
        switch (code) {
          case 0: {
            chunks.push(65533);
            column++;
            break;
          }
          case 9: {
            const next = Math.ceil(column / 4) * 4;
            chunks.push(-2);
            while (column++ < next) {
              chunks.push(-1);
            }
            break;
          }
          case 10: {
            chunks.push(-4);
            column = 1;
            break;
          }
          default: {
            atCarriageReturn = true;
            column = 1;
          }
        }
      }
      startPosition = endPosition + 1;
    }
    if (end) {
      if (atCarriageReturn) {
        chunks.push(-5);
      }
      if (buffer) {
        chunks.push(buffer);
      }
      chunks.push(null);
    }
    return chunks;
  }
}
// node_modules/micromark-util-decode-string/index.js
var characterEscapeOrReference = /\\([!-/:-@[-`{-~])|&(#(?:\d{1,7}|x[\da-f]{1,6})|[\da-z]{1,31});/gi;
function decodeString(value) {
  return value.replace(characterEscapeOrReference, decode);
}
function decode($0, $1, $2) {
  if ($1) {
    return $1;
  }
  const head = $2.charCodeAt(0);
  if (head === 35) {
    const head = $2.charCodeAt(1);
    const hex = head === 120 || head === 88;
    return decodeNumericCharacterReference($2.slice(hex ? 2 : 1), hex ? 16 : 10);
  }
  return decodeNamedCharacterReference($2) || $0;
}

// node_modules/unist-util-stringify-position/lib/index.js
function stringifyPosition(value) {
  if (!value || typeof value !== "object") {
    return "";
  }
  if ("position" in value || "type" in value) {
    return position3(value.position);
  }
  if ("start" in value || "end" in value) {
    return position3(value);
  }
  if ("line" in value || "column" in value) {
    return point2(value);
  }
  return "";
}
function point2(point) {
  return index(point && point.line) + ":" + index(point && point.column);
}
function position3(pos) {
  return point2(pos && pos.start) + "-" + point2(pos && pos.end);
}
function index(value) {
  return value && typeof value === "number" ? value : 1;
}
// node_modules/mdast-util-from-markdown/lib/index.js
var own5 = {}.hasOwnProperty;
function fromMarkdown(value, encoding, options) {
  if (encoding && typeof encoding === "object") {
    options = encoding;
    encoding = undefined;
  }
  return compiler(options)(postprocess(parse(options).document().write(preprocess()(value, encoding, true))));
}
function compiler(options) {
  const config = {
    afterExit: [],
    beforeEnter: [],
    transforms: [],
    canContainEols: ["emphasis", "fragment", "heading", "paragraph", "strong"],
    enter: {
      autolink: opener(link),
      autolinkProtocol: onenterdata,
      autolinkEmail: onenterdata,
      atxHeading: opener(heading),
      blockQuote: opener(blockQuote),
      characterEscape: onenterdata,
      characterReference: onenterdata,
      codeFenced: opener(codeFlow),
      codeFencedFenceInfo: buffer,
      codeFencedFenceMeta: buffer,
      codeIndented: opener(codeFlow, buffer),
      codeText: opener(codeText, buffer),
      codeTextData: onenterdata,
      data: onenterdata,
      codeFlowValue: onenterdata,
      definition: opener(definition),
      definitionDestinationString: buffer,
      definitionLabelString: buffer,
      definitionTitleString: buffer,
      emphasis: opener(emphasis),
      hardBreakEscape: opener(hardBreak),
      hardBreakTrailing: opener(hardBreak),
      htmlFlow: opener(html, buffer),
      htmlFlowData: onenterdata,
      htmlText: opener(html, buffer),
      htmlTextData: onenterdata,
      image: opener(image),
      label: buffer,
      link: opener(link),
      listItem: opener(listItem),
      listItemValue: onenterlistitemvalue,
      listOrdered: opener(list, onenterlistordered),
      listUnordered: opener(list),
      paragraph: opener(paragraph),
      reference: onenterreference,
      referenceString: buffer,
      resourceDestinationString: buffer,
      resourceTitleString: buffer,
      setextHeading: opener(heading),
      strong: opener(strong),
      thematicBreak: opener(thematicBreak)
    },
    exit: {
      atxHeading: closer(),
      atxHeadingSequence: onexitatxheadingsequence,
      autolink: closer(),
      autolinkEmail: onexitautolinkemail,
      autolinkProtocol: onexitautolinkprotocol,
      blockQuote: closer(),
      characterEscapeValue: onexitdata,
      characterReferenceMarkerHexadecimal: onexitcharacterreferencemarker,
      characterReferenceMarkerNumeric: onexitcharacterreferencemarker,
      characterReferenceValue: onexitcharacterreferencevalue,
      characterReference: onexitcharacterreference,
      codeFenced: closer(onexitcodefenced),
      codeFencedFence: onexitcodefencedfence,
      codeFencedFenceInfo: onexitcodefencedfenceinfo,
      codeFencedFenceMeta: onexitcodefencedfencemeta,
      codeFlowValue: onexitdata,
      codeIndented: closer(onexitcodeindented),
      codeText: closer(onexitcodetext),
      codeTextData: onexitdata,
      data: onexitdata,
      definition: closer(),
      definitionDestinationString: onexitdefinitiondestinationstring,
      definitionLabelString: onexitdefinitionlabelstring,
      definitionTitleString: onexitdefinitiontitlestring,
      emphasis: closer(),
      hardBreakEscape: closer(onexithardbreak),
      hardBreakTrailing: closer(onexithardbreak),
      htmlFlow: closer(onexithtmlflow),
      htmlFlowData: onexitdata,
      htmlText: closer(onexithtmltext),
      htmlTextData: onexitdata,
      image: closer(onexitimage),
      label: onexitlabel,
      labelText: onexitlabeltext,
      lineEnding: onexitlineending,
      link: closer(onexitlink),
      listItem: closer(),
      listOrdered: closer(),
      listUnordered: closer(),
      paragraph: closer(),
      referenceString: onexitreferencestring,
      resourceDestinationString: onexitresourcedestinationstring,
      resourceTitleString: onexitresourcetitlestring,
      resource: onexitresource,
      setextHeading: closer(onexitsetextheading),
      setextHeadingLineSequence: onexitsetextheadinglinesequence,
      setextHeadingText: onexitsetextheadingtext,
      strong: closer(),
      thematicBreak: closer()
    }
  };
  configure(config, (options || {}).mdastExtensions || []);
  const data = {};
  return compile;
  function compile(events) {
    let tree = {
      type: "root",
      children: [],
      position: undefined
    };
    const context = {
      stack: [tree],
      tokenStack: [],
      config,
      enter,
      exit,
      buffer,
      resume,
      data
    };
    const listStack = [];
    const prepared = [];
    let index = -1;
    while (++index < events.length) {
      prepared.push(events[index]);
      if (events[index][1].type === "listOrdered" || events[index][1].type === "listUnordered") {
        if (events[index][0] === "enter") {
          listStack.push(prepared.length - 1);
        } else {
          const tail = listStack.pop();
          prepareList(prepared, tail);
        }
      }
    }
    events = prepared;
    index = -1;
    while (++index < events.length) {
      const handler = config[events[index][0]];
      if (events[index][0] === "enter" && config.beforeEnter.length > 0) {
        callListeners(config.beforeEnter, {
          ...context,
          sliceSerialize: events[index][2].sliceSerialize
        }, events[index][1]);
      }
      if (own5.call(handler, events[index][1].type)) {
        handler[events[index][1].type].call({
          ...context,
          sliceSerialize: events[index][2].sliceSerialize
        }, events[index][1]);
      }
      if (events[index][0] === "exit" && config.afterExit.length > 0) {
        callListeners(config.afterExit, {
          ...context,
          sliceSerialize: events[index][2].sliceSerialize
        }, events[index][1]);
      }
    }
    if (context.tokenStack.length > 0) {
      const tail = context.tokenStack[context.tokenStack.length - 1];
      const handler = tail[1] || defaultOnError;
      handler.call(context, undefined, tail[0]);
    }
    tree.position = {
      start: point3(events.length > 0 ? events[0][1].start : {
        line: 1,
        column: 1,
        offset: 0
      }),
      end: point3(events.length > 0 ? events[events.length - 2][1].end : {
        line: 1,
        column: 1,
        offset: 0
      })
    };
    index = -1;
    while (++index < config.transforms.length) {
      tree = config.transforms[index](tree) || tree;
    }
    return tree;
  }
  function callListeners(listeners, context, token) {
    let index = -1;
    while (++index < listeners.length) {
      listeners[index].call(context, token);
    }
  }
  function prepareList(events, start) {
    const end = events.length - 1;
    let index = start - 1;
    let containerBalance = -1;
    let listSpread = false;
    let listItem;
    let lineIndex;
    let firstBlankLineIndex;
    let atMarker;
    const insertions = [];
    while (++index <= end) {
      const event = events[index];
      switch (event[1].type) {
        case "listUnordered":
        case "listOrdered":
        case "blockQuote": {
          if (event[0] === "enter") {
            containerBalance++;
          } else {
            containerBalance--;
          }
          atMarker = undefined;
          break;
        }
        case "lineEndingBlank": {
          if (event[0] === "enter") {
            if (listItem && !atMarker && !containerBalance && !firstBlankLineIndex) {
              firstBlankLineIndex = index;
            }
            atMarker = undefined;
          }
          break;
        }
        case "linePrefix":
        case "listItemValue":
        case "listItemMarker":
        case "listItemPrefix":
        case "listItemPrefixWhitespace": {
          break;
        }
        default: {
          atMarker = undefined;
        }
      }
      if (!containerBalance && event[0] === "enter" && event[1].type === "listItemPrefix" || containerBalance === -1 && event[0] === "exit" && (event[1].type === "listUnordered" || event[1].type === "listOrdered")) {
        if (listItem) {
          let tailIndex = index;
          lineIndex = undefined;
          while (tailIndex--) {
            const tailEvent = events[tailIndex];
            if (tailEvent[1].type === "lineEnding" || tailEvent[1].type === "lineEndingBlank") {
              if (tailEvent[0] === "exit")
                continue;
              if (lineIndex) {
                events[lineIndex][1].type = "lineEndingBlank";
                listSpread = true;
              }
              tailEvent[1].type = "lineEnding";
              lineIndex = tailIndex;
            } else if (tailEvent[1].type === "linePrefix" || tailEvent[1].type === "blockQuotePrefix" || tailEvent[1].type === "blockQuotePrefixWhitespace" || tailEvent[1].type === "blockQuoteMarker" || tailEvent[1].type === "listItemIndent") {} else {
              break;
            }
          }
          if (firstBlankLineIndex && (!lineIndex || firstBlankLineIndex < lineIndex)) {
            listItem._spread = true;
          }
          listItem.end = Object.assign({}, lineIndex ? events[lineIndex][1].start : event[1].end);
          insertions.push({
            at: lineIndex || index,
            event: ["exit", listItem, event[2]]
          });
        }
        if (event[1].type === "listItemPrefix") {
          const item = {
            type: "listItem",
            _spread: false,
            start: Object.assign({}, event[1].start),
            end: undefined
          };
          listItem = item;
          insertions.push({
            at: index,
            event: ["enter", item, event[2]]
          });
          firstBlankLineIndex = undefined;
          atMarker = true;
        }
      }
    }
    const listEvents = events.splice(start);
    let insertion = 0;
    index = -1;
    while (++index < listEvents.length) {
      while (insertion < insertions.length && insertions[insertion].at === start + index) {
        events.push(insertions[insertion++].event);
      }
      events.push(listEvents[index]);
    }
    events[start][1]._spread = listSpread;
  }
  function opener(create, and) {
    return open;
    function open(token) {
      enter.call(this, create(token), token);
      if (and)
        and.call(this, token);
    }
  }
  function buffer() {
    this.stack.push({
      type: "fragment",
      children: []
    });
  }
  function enter(node, token, errorHandler) {
    const parent = this.stack[this.stack.length - 1];
    const siblings = parent.children;
    siblings.push(node);
    this.stack.push(node);
    this.tokenStack.push([token, errorHandler || undefined]);
    node.position = {
      start: point3(token.start),
      end: undefined
    };
  }
  function closer(and) {
    return close;
    function close(token) {
      if (and)
        and.call(this, token);
      exit.call(this, token);
    }
  }
  function exit(token, onExitError) {
    const node = this.stack.pop();
    const open = this.tokenStack.pop();
    if (!open) {
      throw new Error("Cannot close `" + token.type + "` (" + stringifyPosition({
        start: token.start,
        end: token.end
      }) + "): it’s not open");
    }
    if (open[0].type !== token.type) {
      if (onExitError) {
        onExitError.call(this, token, open[0]);
      } else {
        const handler = open[1] || defaultOnError;
        handler.call(this, token, open[0]);
      }
    }
    node.position.end = point3(token.end);
  }
  function resume() {
    return toString2(this.stack.pop());
  }
  function onenterlistordered() {
    this.data.expectingFirstListItemValue = true;
  }
  function onenterlistitemvalue(token) {
    if (this.data.expectingFirstListItemValue) {
      const ancestor = this.stack[this.stack.length - 2];
      ancestor.start = Number.parseInt(this.sliceSerialize(token), 10);
      this.data.expectingFirstListItemValue = undefined;
    }
  }
  function onexitcodefencedfenceinfo() {
    const data = this.resume();
    const node = this.stack[this.stack.length - 1];
    node.lang = data;
  }
  function onexitcodefencedfencemeta() {
    const data = this.resume();
    const node = this.stack[this.stack.length - 1];
    node.meta = data;
  }
  function onexitcodefencedfence() {
    if (this.data.flowCodeInside)
      return;
    this.buffer();
    this.data.flowCodeInside = true;
  }
  function onexitcodefenced() {
    const data = this.resume();
    const node = this.stack[this.stack.length - 1];
    node.value = data.replace(/^(\r?\n|\r)|(\r?\n|\r)$/g, "");
    this.data.flowCodeInside = undefined;
  }
  function onexitcodeindented() {
    const data = this.resume();
    const node = this.stack[this.stack.length - 1];
    node.value = data.replace(/(\r?\n|\r)$/g, "");
  }
  function onexitdefinitionlabelstring(token) {
    const label = this.resume();
    const node = this.stack[this.stack.length - 1];
    node.label = label;
    node.identifier = normalizeIdentifier(this.sliceSerialize(token)).toLowerCase();
  }
  function onexitdefinitiontitlestring() {
    const data = this.resume();
    const node = this.stack[this.stack.length - 1];
    node.title = data;
  }
  function onexitdefinitiondestinationstring() {
    const data = this.resume();
    const node = this.stack[this.stack.length - 1];
    node.url = data;
  }
  function onexitatxheadingsequence(token) {
    const node = this.stack[this.stack.length - 1];
    if (!node.depth) {
      const depth = this.sliceSerialize(token).length;
      node.depth = depth;
    }
  }
  function onexitsetextheadingtext() {
    this.data.setextHeadingSlurpLineEnding = true;
  }
  function onexitsetextheadinglinesequence(token) {
    const node = this.stack[this.stack.length - 1];
    node.depth = this.sliceSerialize(token).codePointAt(0) === 61 ? 1 : 2;
  }
  function onexitsetextheading() {
    this.data.setextHeadingSlurpLineEnding = undefined;
  }
  function onenterdata(token) {
    const node = this.stack[this.stack.length - 1];
    const siblings = node.children;
    let tail = siblings[siblings.length - 1];
    if (!tail || tail.type !== "text") {
      tail = text();
      tail.position = {
        start: point3(token.start),
        end: undefined
      };
      siblings.push(tail);
    }
    this.stack.push(tail);
  }
  function onexitdata(token) {
    const tail = this.stack.pop();
    tail.value += this.sliceSerialize(token);
    tail.position.end = point3(token.end);
  }
  function onexitlineending(token) {
    const context = this.stack[this.stack.length - 1];
    if (this.data.atHardBreak) {
      const tail = context.children[context.children.length - 1];
      tail.position.end = point3(token.end);
      this.data.atHardBreak = undefined;
      return;
    }
    if (!this.data.setextHeadingSlurpLineEnding && config.canContainEols.includes(context.type)) {
      onenterdata.call(this, token);
      onexitdata.call(this, token);
    }
  }
  function onexithardbreak() {
    this.data.atHardBreak = true;
  }
  function onexithtmlflow() {
    const data = this.resume();
    const node = this.stack[this.stack.length - 1];
    node.value = data;
  }
  function onexithtmltext() {
    const data = this.resume();
    const node = this.stack[this.stack.length - 1];
    node.value = data;
  }
  function onexitcodetext() {
    const data = this.resume();
    const node = this.stack[this.stack.length - 1];
    node.value = data;
  }
  function onexitlink() {
    const node = this.stack[this.stack.length - 1];
    if (this.data.inReference) {
      const referenceType = this.data.referenceType || "shortcut";
      node.type += "Reference";
      node.referenceType = referenceType;
      delete node.url;
      delete node.title;
    } else {
      delete node.identifier;
      delete node.label;
    }
    this.data.referenceType = undefined;
  }
  function onexitimage() {
    const node = this.stack[this.stack.length - 1];
    if (this.data.inReference) {
      const referenceType = this.data.referenceType || "shortcut";
      node.type += "Reference";
      node.referenceType = referenceType;
      delete node.url;
      delete node.title;
    } else {
      delete node.identifier;
      delete node.label;
    }
    this.data.referenceType = undefined;
  }
  function onexitlabeltext(token) {
    const string = this.sliceSerialize(token);
    const ancestor = this.stack[this.stack.length - 2];
    ancestor.label = decodeString(string);
    ancestor.identifier = normalizeIdentifier(string).toLowerCase();
  }
  function onexitlabel() {
    const fragment = this.stack[this.stack.length - 1];
    const value = this.resume();
    const node = this.stack[this.stack.length - 1];
    this.data.inReference = true;
    if (node.type === "link") {
      const children = fragment.children;
      node.children = children;
    } else {
      node.alt = value;
    }
  }
  function onexitresourcedestinationstring() {
    const data = this.resume();
    const node = this.stack[this.stack.length - 1];
    node.url = data;
  }
  function onexitresourcetitlestring() {
    const data = this.resume();
    const node = this.stack[this.stack.length - 1];
    node.title = data;
  }
  function onexitresource() {
    this.data.inReference = undefined;
  }
  function onenterreference() {
    this.data.referenceType = "collapsed";
  }
  function onexitreferencestring(token) {
    const label = this.resume();
    const node = this.stack[this.stack.length - 1];
    node.label = label;
    node.identifier = normalizeIdentifier(this.sliceSerialize(token)).toLowerCase();
    this.data.referenceType = "full";
  }
  function onexitcharacterreferencemarker(token) {
    this.data.characterReferenceType = token.type;
  }
  function onexitcharacterreferencevalue(token) {
    const data = this.sliceSerialize(token);
    const type = this.data.characterReferenceType;
    let value;
    if (type) {
      value = decodeNumericCharacterReference(data, type === "characterReferenceMarkerNumeric" ? 10 : 16);
      this.data.characterReferenceType = undefined;
    } else {
      const result = decodeNamedCharacterReference(data);
      value = result;
    }
    const tail = this.stack[this.stack.length - 1];
    tail.value += value;
  }
  function onexitcharacterreference(token) {
    const tail = this.stack.pop();
    tail.position.end = point3(token.end);
  }
  function onexitautolinkprotocol(token) {
    onexitdata.call(this, token);
    const node = this.stack[this.stack.length - 1];
    node.url = this.sliceSerialize(token);
  }
  function onexitautolinkemail(token) {
    onexitdata.call(this, token);
    const node = this.stack[this.stack.length - 1];
    node.url = "mailto:" + this.sliceSerialize(token);
  }
  function blockQuote() {
    return {
      type: "blockquote",
      children: [],
      position: undefined
    };
  }
  function codeFlow() {
    return {
      type: "code",
      lang: null,
      meta: null,
      value: "",
      position: undefined
    };
  }
  function codeText() {
    return {
      type: "inlineCode",
      value: "",
      position: undefined
    };
  }
  function definition() {
    return {
      type: "definition",
      identifier: "",
      label: null,
      title: null,
      url: "",
      position: undefined
    };
  }
  function emphasis() {
    return {
      type: "emphasis",
      children: [],
      position: undefined
    };
  }
  function heading() {
    return {
      type: "heading",
      depth: 0,
      children: [],
      position: undefined
    };
  }
  function hardBreak() {
    return {
      type: "break",
      position: undefined
    };
  }
  function html() {
    return {
      type: "html",
      value: "",
      position: undefined
    };
  }
  function image() {
    return {
      type: "image",
      title: null,
      url: "",
      alt: null,
      position: undefined
    };
  }
  function link() {
    return {
      type: "link",
      title: null,
      url: "",
      children: [],
      position: undefined
    };
  }
  function list(token) {
    return {
      type: "list",
      ordered: token.type === "listOrdered",
      start: null,
      spread: token._spread,
      children: [],
      position: undefined
    };
  }
  function listItem(token) {
    return {
      type: "listItem",
      spread: token._spread,
      checked: null,
      children: [],
      position: undefined
    };
  }
  function paragraph() {
    return {
      type: "paragraph",
      children: [],
      position: undefined
    };
  }
  function strong() {
    return {
      type: "strong",
      children: [],
      position: undefined
    };
  }
  function text() {
    return {
      type: "text",
      value: "",
      position: undefined
    };
  }
  function thematicBreak() {
    return {
      type: "thematicBreak",
      position: undefined
    };
  }
}
function point3(d) {
  return {
    line: d.line,
    column: d.column,
    offset: d.offset
  };
}
function configure(combined, extensions) {
  let index = -1;
  while (++index < extensions.length) {
    const value = extensions[index];
    if (Array.isArray(value)) {
      configure(combined, value);
    } else {
      extension(combined, value);
    }
  }
}
function extension(combined, extension) {
  let key;
  for (key in extension) {
    if (own5.call(extension, key)) {
      switch (key) {
        case "canContainEols": {
          const right = extension[key];
          if (right) {
            combined[key].push(...right);
          }
          break;
        }
        case "transforms": {
          const right = extension[key];
          if (right) {
            combined[key].push(...right);
          }
          break;
        }
        case "afterExit":
        case "beforeEnter": {
          const right = extension[key];
          if (right) {
            combined[key].push(right);
          }
          break;
        }
        case "enter":
        case "exit": {
          const right = extension[key];
          if (right) {
            Object.assign(combined[key], right);
          }
          break;
        }
      }
    }
  }
}
function defaultOnError(left, right) {
  if (left) {
    throw new Error("Cannot close `" + left.type + "` (" + stringifyPosition({
      start: left.start,
      end: left.end
    }) + "): a different token (`" + right.type + "`, " + stringifyPosition({
      start: right.start,
      end: right.end
    }) + ") is open");
  }
  throw new Error("Cannot close document, a token (`" + right.type + "`, " + stringifyPosition({
    start: right.start,
    end: right.end
  }) + ") is still open");
}
// node_modules/devlop/lib/default.js
function ok() {}

// node_modules/mdast-util-find-and-replace/node_modules/escape-string-regexp/index.js
function escapeStringRegexp(string) {
  if (typeof string !== "string") {
    throw new TypeError("Expected a string");
  }
  return string.replace(/[|\\{}()[\]^$+*?.]/g, "\\$&").replace(/-/g, "\\x2d");
}

// node_modules/unist-util-is/lib/index.js
var convert = function(test) {
  if (test === null || test === undefined) {
    return ok2;
  }
  if (typeof test === "function") {
    return castFactory(test);
  }
  if (typeof test === "object") {
    return Array.isArray(test) ? anyFactory(test) : propertiesFactory(test);
  }
  if (typeof test === "string") {
    return typeFactory(test);
  }
  throw new Error("Expected function, string, or object as test");
};
function anyFactory(tests) {
  const checks = [];
  let index = -1;
  while (++index < tests.length) {
    checks[index] = convert(tests[index]);
  }
  return castFactory(any);
  function any(...parameters) {
    let index = -1;
    while (++index < checks.length) {
      if (checks[index].apply(this, parameters))
        return true;
    }
    return false;
  }
}
function propertiesFactory(check) {
  const checkAsRecord = check;
  return castFactory(all);
  function all(node) {
    const nodeAsRecord = node;
    let key;
    for (key in check) {
      if (nodeAsRecord[key] !== checkAsRecord[key])
        return false;
    }
    return true;
  }
}
function typeFactory(check) {
  return castFactory(type);
  function type(node) {
    return node && node.type === check;
  }
}
function castFactory(testFunction) {
  return check;
  function check(value, index, parent) {
    return Boolean(looksLikeANode(value) && testFunction.call(this, value, typeof index === "number" ? index : undefined, parent || undefined));
  }
}
function ok2() {
  return true;
}
function looksLikeANode(value) {
  return value !== null && typeof value === "object" && "type" in value;
}
// node_modules/unist-util-visit-parents/lib/color.js
function color(d) {
  return d;
}

// node_modules/unist-util-visit-parents/lib/index.js
var empty3 = [];
var CONTINUE = true;
var EXIT = false;
var SKIP = "skip";
function visitParents(tree, testOrEnterOrVisitors, enterOrVisitorsOrReverse, reverse) {
  if (!tree || typeof tree !== "object") {
    throw new Error("Unexpected value `" + tree + "` for `tree`, expected node");
  }
  let preorder = true;
  let check;
  let visitors;
  let enter;
  let exit;
  if (typeof enterOrVisitorsOrReverse === "function" || enterOrVisitorsOrReverse && typeof enterOrVisitorsOrReverse === "object") {
    check = testOrEnterOrVisitors;
    visitors = enterOrVisitorsOrReverse;
    if (reverse)
      preorder = false;
  } else {
    visitors = testOrEnterOrVisitors;
    if (enterOrVisitorsOrReverse)
      preorder = false;
  }
  if (typeof visitors === "function") {
    enter = visitors;
  } else if (visitors && typeof visitors === "object") {
    if (visitors.enter === null || visitors.enter === undefined) {} else if (typeof visitors.enter === "function") {
      enter = visitors.enter;
    } else {
      throw new Error("Unexpected value `" + visitors.enter + "` for `visitors.enter`, expected optional visitor");
    }
    if (typeof visitors.exit === "function") {
      exit = visitors.exit;
    } else {
      throw new Error("Unexpected value `" + visitors.exit + "` for `visitors.exit`, expected visitor (pass a visitor directly if you only want an enter visitor)");
    }
  } else {
    throw new Error("Unexpected value `" + visitors + "` for `enter` or `visitors`, expected visitor or object with visitors");
  }
  const is = convert(check);
  const step = preorder ? 1 : -1;
  factory(tree, undefined, [])();
  function factory(node, index, parents) {
    const value = node && typeof node === "object" ? node : {};
    if (typeof value.type === "string") {
      const name = typeof value.tagName === "string" ? value.tagName : typeof value.name === "string" ? value.name : undefined;
      Object.defineProperty(visit, "name", {
        value: "node (" + color(node.type + (name ? "<" + name + ">" : "")) + ")"
      });
    }
    return visit;
    function visit() {
      const matches = !check || is(node, index, parents[parents.length - 1] || undefined);
      let result = empty3;
      if (enter && matches) {
        result = toResult(enter(node, parents, index));
        if (result[0] === EXIT) {
          return result;
        }
      }
      if ("children" in node && node.children) {
        const nodeAsParent = node;
        if (nodeAsParent.children && result[0] !== SKIP) {
          let offset = (preorder ? -1 : nodeAsParent.children.length) + step;
          const grandparents = [...parents, nodeAsParent];
          while (offset > -1 && offset < nodeAsParent.children.length) {
            const child = nodeAsParent.children[offset];
            const subresult = factory(child, offset, grandparents)();
            if (subresult[0] === EXIT) {
              return subresult;
            }
            offset = typeof subresult[1] === "number" ? subresult[1] : offset + step;
          }
        }
      }
      if (exit && matches) {
        const exitResult = toResult(exit(node, parents, index));
        if (exitResult[0] === SKIP) {
          throw new Error("Unexpected value `" + exitResult[0] + "` from `exit`, expected `CONTINUE`, `EXIT`, index, or nothing");
        }
        if (exitResult[0] === EXIT || typeof exitResult[1] === "number") {
          return exitResult;
        }
      }
      return result;
    }
  }
}
function toResult(value) {
  if (Array.isArray(value)) {
    return value;
  }
  if (typeof value === "number") {
    return [CONTINUE, value];
  }
  return value === null || value === undefined ? empty3 : [value];
}
// node_modules/mdast-util-find-and-replace/lib/index.js
function findAndReplace(tree, list, options) {
  const settings = options || {};
  const ignored = convert(settings.ignore || []);
  const pairs = toPairs(list);
  let pairIndex = -1;
  while (++pairIndex < pairs.length) {
    visitParents(tree, visitor);
  }
  function visitor(node, parents, index) {
    if (node.type === "text" && typeof index === "number") {
      return handler(node, parents, index);
    }
    if (ignored(node, index, parents[parents.length - 1]))
      return SKIP;
  }
  function handler(node, parents, index) {
    const parent = parents[parents.length - 1];
    const find = pairs[pairIndex][0];
    const replace = pairs[pairIndex][1];
    let start = 0;
    let change = false;
    let nodes = [];
    find.lastIndex = 0;
    let match = find.exec(node.value);
    while (match) {
      const position = match.index;
      const matchObject = {
        index: match.index,
        input: match.input,
        stack: [...parents, node]
      };
      let value = replace(...match, matchObject);
      if (typeof value === "string") {
        value = value.length > 0 ? { type: "text", value } : undefined;
      }
      if (value !== false) {
        if (start !== position) {
          add({ type: "text", value: node.value.slice(start, position) });
        }
        if (Array.isArray(value)) {
          for (const child of value)
            add(child);
        } else if (value) {
          add(value);
        }
        start = position + match[0].length;
        change = true;
      }
      if (value === false || match[0].length === 0) {
        const code = node.value.codePointAt(position) || 0;
        find.lastIndex = position + (/[uv]/.test(find.flags) && code > 65535 ? 2 : 1);
      }
      if (!find.global) {
        break;
      }
      match = find.exec(node.value);
    }
    if (change) {
      if (start < node.value.length) {
        add({ type: "text", value: node.value.slice(start) });
      }
      parent.children.splice(index, 1, ...nodes);
    } else {
      nodes = [node];
    }
    return index + nodes.length;
    function add(child) {
      const previous = nodes[nodes.length - 1];
      if (previous && previous.type === "text" && child.type === "text") {
        previous.value += child.value;
      } else {
        nodes.push(child);
      }
    }
  }
}
function toPairs(tupleOrList) {
  if (!Array.isArray(tupleOrList)) {
    throw new TypeError("Expected find and replace tuple or list of tuples");
  }
  const result = [];
  const list = !tupleOrList[0] || Array.isArray(tupleOrList[0]) ? tupleOrList : [tupleOrList];
  let index = -1;
  while (++index < list.length) {
    const tuple = list[index];
    result.push([toExpression(tuple[0]), toFunction(tuple[1])]);
  }
  return result;
}
function toExpression(find) {
  return typeof find === "string" ? new RegExp(escapeStringRegexp(find), "g") : find;
}
function toFunction(replace) {
  return typeof replace === "function" ? replace : function() {
    return replace;
  };
}
// node_modules/mdast-util-gfm-autolink-literal/lib/index.js
function gfmAutolinkLiteralFromMarkdown() {
  return {
    transforms: [transformGfmAutolinkLiterals],
    enter: {
      literalAutolink: enterLiteralAutolink,
      literalAutolinkEmail: enterLiteralAutolinkValue,
      literalAutolinkHttp: enterLiteralAutolinkValue,
      literalAutolinkWww: enterLiteralAutolinkValue
    },
    exit: {
      literalAutolink: exitLiteralAutolink,
      literalAutolinkEmail: exitLiteralAutolinkEmail,
      literalAutolinkHttp: exitLiteralAutolinkHttp,
      literalAutolinkWww: exitLiteralAutolinkWww
    }
  };
}
function enterLiteralAutolink(token) {
  this.enter({ type: "link", title: null, url: "", children: [], position: undefined }, token);
}
function enterLiteralAutolinkValue(token) {
  this.config.enter.autolinkProtocol.call(this, token);
}
function exitLiteralAutolinkHttp(token) {
  this.config.exit.autolinkProtocol.call(this, token);
}
function exitLiteralAutolinkWww(token) {
  this.config.exit.data.call(this, token);
  const node = this.stack[this.stack.length - 1];
  ok(node.type === "link");
  node.url = "http://" + this.sliceSerialize(token);
}
function exitLiteralAutolinkEmail(token) {
  this.config.exit.autolinkEmail.call(this, token);
}
function exitLiteralAutolink(token) {
  this.exit(token);
}
function transformGfmAutolinkLiterals(tree) {
  findAndReplace(tree, [
    [
      /(?<![\da-z])(https?:\/\/|www(?=\.))([\w-]*\.[\w\-.]*)([^\t\n\r ]*)/gi,
      findUrl
    ],
    [
      /(?<![\w+\-.@])xmpp:([\w+\-.]+)@([\w-]+(?:\.[\w-]+)+)(\/(?:[\w\-/]|\.(?=[\dA-Za-z]))*)?/g,
      findXmpp
    ],
    [/(?<![\w+\-.@])mailto:([\w+\-.]+)@([\w-]+(?:\.[\w-]+)+)/g, findMailto],
    [
      /(?<![\w+\-.]|(?:^|[^\d@A-Za-z])(?:mailto|xmpp):)([\w+\-.]+)@([\w-]+(?:\.[\w-]+)+)/g,
      findEmail
    ]
  ], { ignore: ["link", "linkReference"] });
}
function findUrl(_, protocol, domain, path, match) {
  if (!previous2(match)) {
    return false;
  }
  let prefix = "";
  if (/^w/i.test(protocol)) {
    domain = protocol + domain;
    protocol = "";
    prefix = "http://";
  }
  if (unicodePunctuation(domain.charCodeAt(0)) || !isCorrectDomain(domain)) {
    return false;
  }
  const parts = splitUrl(domain + path);
  const result = {
    type: "link",
    title: null,
    url: prefix + protocol + parts[0],
    children: [{ type: "text", value: protocol + parts[0], position: undefined }],
    position: undefined
  };
  if (parts[1]) {
    return [result, { type: "text", value: parts[1], position: undefined }];
  }
  return result;
}
function findEmail(_, atext, label) {
  if (/[\d\-_]$/.test(label)) {
    return false;
  }
  return {
    type: "link",
    title: null,
    url: "mailto:" + atext + "@" + label,
    children: [{ type: "text", value: atext + "@" + label, position: undefined }],
    position: undefined
  };
}
function findMailto(_, atext, label) {
  if (/[\d\-_]$/.test(label)) {
    return false;
  }
  const value = "mailto:" + atext + "@" + label;
  return {
    type: "link",
    title: null,
    url: value,
    children: [{ type: "text", value, position: undefined }],
    position: undefined
  };
}
function findXmpp(matchValue, atext, label, resource, match) {
  if (/[\d\-_]$/.test(label) || resource && (!/[A-Za-z]$/.test(resource) || match.input.charAt(match.index + matchValue.length) === "@")) {
    return false;
  }
  const value = "xmpp:" + atext + "@" + label + (resource || "");
  return {
    type: "link",
    title: null,
    url: value,
    children: [{ type: "text", value, position: undefined }],
    position: undefined
  };
}
function isCorrectDomain(domain) {
  const parts = domain.split(".");
  if (parts.length < 2 || parts[parts.length - 1] && (/_/.test(parts[parts.length - 1]) || !/[\dA-Za-z]/.test(parts[parts.length - 1])) || parts[parts.length - 2] && (/_/.test(parts[parts.length - 2]) || !/[\dA-Za-z]/.test(parts[parts.length - 2]))) {
    return false;
  }
  return true;
}
function splitUrl(url) {
  let index = url.length;
  while (index > 0) {
    const code = url.charCodeAt(index - 1);
    if (code === 33 || code === 34 || code === 38 || code === 39 || code === 41 || code === 44 || code === 46 || code === 58 || code === 59 || code === 60 || code === 62 || code === 63 || code === 93 || code === 125) {
      index--;
    } else {
      break;
    }
  }
  if (index === url.length) {
    return [url, undefined];
  }
  let trail = url.slice(index);
  url = url.slice(0, index);
  let closingParenIndex = trail.indexOf(")");
  const openingParens = ccount(url, "(");
  let closingParens = ccount(url, ")");
  while (closingParenIndex !== -1 && openingParens > closingParens) {
    url += trail.slice(0, closingParenIndex + 1);
    trail = trail.slice(closingParenIndex + 1);
    closingParenIndex = trail.indexOf(")");
    closingParens++;
  }
  return [url, trail];
}
function previous2(match) {
  const code = match.input.charCodeAt(match.index - 1);
  return match.index === 0 || unicodeWhitespace(code) || unicodePunctuation(code);
}
// node_modules/mdast-util-gfm-footnote/lib/index.js
footnoteReference.peek = footnoteReferencePeek;
function enterFootnoteCallString() {
  this.buffer();
}
function enterFootnoteCall(token) {
  this.enter({ type: "footnoteReference", identifier: "", label: "" }, token);
}
function enterFootnoteDefinitionLabelString() {
  this.buffer();
}
function enterFootnoteDefinition(token) {
  this.enter({ type: "footnoteDefinition", identifier: "", label: "", children: [] }, token);
}
function exitFootnoteCallString(token) {
  const label = this.resume();
  const node = this.stack[this.stack.length - 1];
  ok(node.type === "footnoteReference");
  node.identifier = normalizeIdentifier(this.sliceSerialize(token)).toLowerCase();
  node.label = label;
}
function exitFootnoteCall(token) {
  this.exit(token);
}
function exitFootnoteDefinitionLabelString(token) {
  const label = this.resume();
  const node = this.stack[this.stack.length - 1];
  ok(node.type === "footnoteDefinition");
  node.identifier = normalizeIdentifier(this.sliceSerialize(token)).toLowerCase();
  node.label = label;
}
function exitFootnoteDefinition(token) {
  this.exit(token);
}
function footnoteReferencePeek() {
  return "[";
}
function footnoteReference(node, _, state, info) {
  const tracker = state.createTracker(info);
  let value = tracker.move("[^");
  const exit = state.enter("footnoteReference");
  const subexit = state.enter("reference");
  value += tracker.move(state.safe(state.associationId(node), { after: "]", before: value }));
  subexit();
  exit();
  value += tracker.move("]");
  return value;
}
function gfmFootnoteFromMarkdown() {
  return {
    enter: {
      gfmFootnoteCallString: enterFootnoteCallString,
      gfmFootnoteCall: enterFootnoteCall,
      gfmFootnoteDefinitionLabelString: enterFootnoteDefinitionLabelString,
      gfmFootnoteDefinition: enterFootnoteDefinition
    },
    exit: {
      gfmFootnoteCallString: exitFootnoteCallString,
      gfmFootnoteCall: exitFootnoteCall,
      gfmFootnoteDefinitionLabelString: exitFootnoteDefinitionLabelString,
      gfmFootnoteDefinition: exitFootnoteDefinition
    }
  };
}
// node_modules/mdast-util-gfm-strikethrough/lib/index.js
handleDelete.attention = attentionDelete;
handleDelete.peek = peekDelete;
function gfmStrikethroughFromMarkdown() {
  return {
    canContainEols: ["delete"],
    enter: { strikethrough: enterStrikethrough },
    exit: { strikethrough: exitStrikethrough }
  };
}
function enterStrikethrough(token) {
  this.enter({ type: "delete", children: [], position: undefined }, token);
}
function exitStrikethrough(token) {
  this.exit(token);
}
function handleDelete(node, _, state, info) {
  const tracker = state.createTracker(info);
  const sequence = state.stack.includes("strikethrough") ? "~" : "~~";
  const exit = state.enter("strikethrough");
  let value = tracker.move(sequence);
  value += state.containerPhrasing(node, {
    ...tracker.current(),
    before: value,
    after: "~"
  });
  value += tracker.move(sequence);
  exit();
  return value;
}
function attentionDelete() {
  return { construct: "strikethrough", markers: ["~"], sizes: [2, 1] };
}
function peekDelete() {
  return "~";
}
// node_modules/unist-util-visit/lib/index.js
function visit(tree, testOrEnterOrVisitors, enterOrVisitorsOrReverse, maybeReverse) {
  let check;
  let visitors;
  let reverse;
  if (typeof enterOrVisitorsOrReverse === "function" || enterOrVisitorsOrReverse && typeof enterOrVisitorsOrReverse === "object") {
    check = testOrEnterOrVisitors;
    visitors = enterOrVisitorsOrReverse;
    reverse = maybeReverse;
  } else {
    visitors = testOrEnterOrVisitors;
    reverse = enterOrVisitorsOrReverse;
  }
  if (typeof visitors === "function") {
    visitParents(tree, check, wrap2(visitors), reverse);
  } else {
    visitParents(tree, check, wrapVisitors(visitors), reverse);
  }
}
function wrapVisitors(visitors) {
  if (!visitors || typeof visitors !== "object")
    return visitors;
  return {
    enter: typeof visitors.enter === "function" ? wrap2(visitors.enter) : visitors.enter,
    exit: typeof visitors.exit === "function" ? wrap2(visitors.exit) : visitors.exit
  };
}
function wrap2(visitor) {
  return overload;
  function overload(node, parents, index) {
    return visitor(node, index, parents[parents.length - 1]);
  }
}
// node_modules/mdast-util-gfm-table/lib/index.js
function gfmTableFromMarkdown() {
  return {
    enter: {
      table: enterTable,
      tableData: enterCell,
      tableHeader: enterCell,
      tableRow: enterRow
    },
    exit: {
      codeText: exitCodeText,
      table: exitTable,
      tableData: exit3,
      tableHeader: exit3,
      tableRow: exit3
    }
  };
}
function enterTable(token) {
  const align = token._align;
  ok(align, "expected `_align` on table");
  this.enter({
    type: "table",
    align: align.map(function(d) {
      return d === "none" ? null : d;
    }),
    children: [],
    position: undefined
  }, token);
  this.data.inTable = true;
}
function exitTable(token) {
  this.exit(token);
  this.data.inTable = undefined;
}
function enterRow(token) {
  this.enter({ type: "tableRow", children: [], position: undefined }, token);
}
function exit3(token) {
  this.exit(token);
}
function enterCell(token) {
  this.enter({ type: "tableCell", children: [], position: undefined }, token);
}
function exitCodeText(token) {
  let value = this.resume();
  if (this.data.inTable) {
    value = value.replace(/\\([\\|])/g, replace2);
  }
  const node = this.stack[this.stack.length - 1];
  ok(node.type === "inlineCode");
  node.value = value;
  this.exit(token);
}
function replace2($0, $1) {
  return $1 === "|" ? $1 : $0;
}
// node_modules/mdast-util-gfm-task-list-item/lib/index.js
function gfmTaskListItemFromMarkdown() {
  return {
    exit: {
      taskListCheckValueChecked: exitCheck,
      taskListCheckValueUnchecked: exitCheck,
      paragraph: exitParagraphWithTaskListItem
    }
  };
}
function exitCheck(token) {
  const node = this.stack[this.stack.length - 2];
  ok(node.type === "listItem");
  node.checked = token.type === "taskListCheckValueChecked";
}
function exitParagraphWithTaskListItem(token) {
  const parent = this.stack[this.stack.length - 2];
  if (parent && parent.type === "listItem" && typeof parent.checked === "boolean") {
    const node = this.stack[this.stack.length - 1];
    ok(node.type === "paragraph");
    const head = node.children[0];
    if (head && head.type === "text") {
      const siblings = parent.children;
      let index = -1;
      let firstParagraph;
      while (++index < siblings.length) {
        const sibling = siblings[index];
        if (sibling.type === "paragraph") {
          firstParagraph = sibling;
          break;
        }
      }
      if (firstParagraph === node) {
        head.value = head.value.slice(1);
        if (head.value.length === 0) {
          node.children.shift();
        } else if (node.position && head.position && typeof head.position.start.offset === "number") {
          head.position.start.column++;
          head.position.start.offset++;
          node.position.start = { ...head.position.start };
        }
      }
    }
  }
  this.exit(token);
}
// node_modules/mdast-util-gfm/lib/index.js
function gfmFromMarkdown() {
  return [
    gfmAutolinkLiteralFromMarkdown(),
    gfmFootnoteFromMarkdown(),
    gfmStrikethroughFromMarkdown(),
    gfmTableFromMarkdown(),
    gfmTaskListItemFromMarkdown()
  ];
}
// node_modules/mdast-util-to-hast/lib/footer.js
function defaultFootnoteBackContent(_, rereferenceIndex) {
  const result = [{ type: "text", value: "↩" }];
  if (rereferenceIndex > 1) {
    result.push({
      type: "element",
      tagName: "sup",
      properties: {},
      children: [{ type: "text", value: String(rereferenceIndex) }]
    });
  }
  return result;
}
function defaultFootnoteBackLabel(referenceIndex, rereferenceIndex) {
  return "Back to reference " + (referenceIndex + 1) + (rereferenceIndex > 1 ? "-" + rereferenceIndex : "");
}
function footer(state) {
  const clobberPrefix = typeof state.options.clobberPrefix === "string" ? state.options.clobberPrefix : "user-content-";
  const footnoteBackContent = state.options.footnoteBackContent || defaultFootnoteBackContent;
  const footnoteBackLabel = state.options.footnoteBackLabel || defaultFootnoteBackLabel;
  const footnoteLabel = state.options.footnoteLabel || "Footnotes";
  const footnoteLabelTagName = state.options.footnoteLabelTagName || "h2";
  const footnoteLabelProperties = state.options.footnoteLabelProperties || {
    className: ["sr-only"]
  };
  const contents = [];
  const listItems = [];
  let referenceIndex = -1;
  while (++referenceIndex < state.footnoteOrder.length) {
    const definition = state.footnoteById.get(state.footnoteOrder[referenceIndex]);
    if (definition) {
      contents[referenceIndex] = state.all(definition);
    }
  }
  referenceIndex = -1;
  while (++referenceIndex < state.footnoteOrder.length) {
    const definition = state.footnoteById.get(state.footnoteOrder[referenceIndex]);
    if (!definition) {
      continue;
    }
    const content = contents[referenceIndex];
    const id = String(definition.identifier).toUpperCase();
    const safeId = normalizeUri(id.toLowerCase());
    let rereferenceIndex = 0;
    const backReferences = [];
    const counts = state.footnoteCounts.get(id);
    while (counts !== undefined && ++rereferenceIndex <= counts) {
      if (backReferences.length > 0) {
        backReferences.push({ type: "text", value: " " });
      }
      let children = typeof footnoteBackContent === "string" ? footnoteBackContent : footnoteBackContent(referenceIndex, rereferenceIndex);
      if (typeof children === "string") {
        children = { type: "text", value: children };
      }
      backReferences.push({
        type: "element",
        tagName: "a",
        properties: {
          href: "#" + clobberPrefix + "fnref-" + safeId + (rereferenceIndex > 1 ? "-" + rereferenceIndex : ""),
          dataFootnoteBackref: "",
          ariaLabel: typeof footnoteBackLabel === "string" ? footnoteBackLabel : footnoteBackLabel(referenceIndex, rereferenceIndex),
          className: ["data-footnote-backref"]
        },
        children: Array.isArray(children) ? children : [children]
      });
    }
    const tail = content[content.length - 1];
    if (tail && tail.type === "element" && tail.tagName === "p") {
      const tailTail = tail.children[tail.children.length - 1];
      if (tailTail && tailTail.type === "text") {
        tailTail.value += " ";
      } else {
        tail.children.push({ type: "text", value: " " });
      }
      tail.children.push(...backReferences);
    } else {
      content.push(...backReferences);
    }
    const listItem = {
      type: "element",
      tagName: "li",
      properties: { id: clobberPrefix + "fn-" + safeId },
      children: state.wrap(content, true)
    };
    state.patch(definition, listItem);
    listItems.push(listItem);
  }
  if (listItems.length === 0) {
    return;
  }
  return {
    type: "element",
    tagName: "section",
    properties: { dataFootnotes: true, className: ["footnotes"] },
    children: [
      {
        type: "element",
        tagName: footnoteLabelTagName,
        properties: {
          ...esm_default(footnoteLabelProperties),
          id: "footnote-label"
        },
        children: [{ type: "text", value: footnoteLabel }]
      },
      { type: "text", value: `
` },
      {
        type: "element",
        tagName: "ol",
        properties: {},
        children: state.wrap(listItems, true)
      },
      { type: "text", value: `
` }
    ]
  };
}

// node_modules/mdast-util-to-hast/lib/handlers/blockquote.js
function blockquote(state, node) {
  const result = {
    type: "element",
    tagName: "blockquote",
    properties: {},
    children: state.wrap(state.all(node), true)
  };
  state.patch(node, result);
  return state.applyData(node, result);
}

// node_modules/mdast-util-to-hast/lib/handlers/break.js
function hardBreak(state, node) {
  const result = { type: "element", tagName: "br", properties: {}, children: [] };
  state.patch(node, result);
  return [state.applyData(node, result), { type: "text", value: `
` }];
}

// node_modules/mdast-util-to-hast/lib/handlers/code.js
function code(state, node) {
  const value = node.value ? node.value + `
` : "";
  const properties = {};
  const language = node.lang ? node.lang.split(/\s+/) : [];
  if (language.length > 0) {
    properties.className = ["language-" + language[0]];
  }
  let result = {
    type: "element",
    tagName: "code",
    properties,
    children: [{ type: "text", value }]
  };
  if (node.meta) {
    result.data = { meta: node.meta };
  }
  state.patch(node, result);
  result = state.applyData(node, result);
  result = { type: "element", tagName: "pre", properties: {}, children: [result] };
  state.patch(node, result);
  return result;
}

// node_modules/mdast-util-to-hast/lib/handlers/delete.js
function strikethrough(state, node) {
  const result = {
    type: "element",
    tagName: "del",
    properties: {},
    children: state.all(node)
  };
  state.patch(node, result);
  return state.applyData(node, result);
}

// node_modules/mdast-util-to-hast/lib/handlers/emphasis.js
function emphasis(state, node) {
  const result = {
    type: "element",
    tagName: "em",
    properties: {},
    children: state.all(node)
  };
  state.patch(node, result);
  return state.applyData(node, result);
}

// node_modules/mdast-util-to-hast/lib/handlers/footnote-reference.js
function footnoteReference2(state, node) {
  const clobberPrefix = typeof state.options.clobberPrefix === "string" ? state.options.clobberPrefix : "user-content-";
  const id = String(node.identifier).toUpperCase();
  const safeId = normalizeUri(id.toLowerCase());
  const index = state.footnoteOrder.indexOf(id);
  let counter;
  let reuseCounter = state.footnoteCounts.get(id);
  if (reuseCounter === undefined) {
    reuseCounter = 0;
    state.footnoteOrder.push(id);
    counter = state.footnoteOrder.length;
  } else {
    counter = index + 1;
  }
  reuseCounter += 1;
  state.footnoteCounts.set(id, reuseCounter);
  const link = {
    type: "element",
    tagName: "a",
    properties: {
      href: "#" + clobberPrefix + "fn-" + safeId,
      id: clobberPrefix + "fnref-" + safeId + (reuseCounter > 1 ? "-" + reuseCounter : ""),
      dataFootnoteRef: true,
      ariaDescribedBy: ["footnote-label"]
    },
    children: [{ type: "text", value: String(counter) }]
  };
  state.patch(node, link);
  const sup = {
    type: "element",
    tagName: "sup",
    properties: {},
    children: [link]
  };
  state.patch(node, sup);
  return state.applyData(node, sup);
}

// node_modules/mdast-util-to-hast/lib/handlers/heading.js
function heading(state, node) {
  const result = {
    type: "element",
    tagName: "h" + node.depth,
    properties: {},
    children: state.all(node)
  };
  state.patch(node, result);
  return state.applyData(node, result);
}

// node_modules/mdast-util-to-hast/lib/handlers/html.js
function html5(state, node) {
  if (state.options.allowDangerousHtml) {
    const result = { type: "raw", value: node.value };
    state.patch(node, result);
    return state.applyData(node, result);
  }
  return;
}

// node_modules/mdast-util-to-hast/lib/revert.js
function revert(state, node) {
  const subtype = node.referenceType;
  let suffix = "]";
  if (subtype === "collapsed") {
    suffix += "[]";
  } else if (subtype === "full") {
    suffix += "[" + (node.label || node.identifier) + "]";
  }
  if (node.type === "imageReference") {
    return [{ type: "text", value: "![" + node.alt + suffix }];
  }
  const contents = state.all(node);
  const head = contents[0];
  if (head && head.type === "text") {
    head.value = "[" + head.value;
  } else {
    contents.unshift({ type: "text", value: "[" });
  }
  const tail = contents[contents.length - 1];
  if (tail && tail.type === "text") {
    tail.value += suffix;
  } else {
    contents.push({ type: "text", value: suffix });
  }
  return contents;
}

// node_modules/mdast-util-to-hast/lib/handlers/image-reference.js
function imageReference(state, node) {
  const id = String(node.identifier).toUpperCase();
  const definition = state.definitionById.get(id);
  if (!definition) {
    return revert(state, node);
  }
  const properties = { src: normalizeUri(definition.url || "") };
  if (node.alt !== null && node.alt !== undefined) {
    properties.alt = node.alt;
  }
  if (definition.title !== null && definition.title !== undefined) {
    properties.title = definition.title;
  }
  const result = { type: "element", tagName: "img", properties, children: [] };
  state.patch(node, result);
  return state.applyData(node, result);
}

// node_modules/mdast-util-to-hast/lib/handlers/image.js
function image(state, node) {
  const properties = { src: normalizeUri(node.url) };
  if (node.alt !== null && node.alt !== undefined) {
    properties.alt = node.alt;
  }
  if (node.title !== null && node.title !== undefined) {
    properties.title = node.title;
  }
  const result = { type: "element", tagName: "img", properties, children: [] };
  state.patch(node, result);
  return state.applyData(node, result);
}

// node_modules/mdast-util-to-hast/lib/handlers/inline-code.js
function inlineCode(state, node) {
  const text = { type: "text", value: node.value.replace(/\r?\n|\r/g, " ") };
  state.patch(node, text);
  const result = {
    type: "element",
    tagName: "code",
    properties: {},
    children: [text]
  };
  state.patch(node, result);
  return state.applyData(node, result);
}

// node_modules/mdast-util-to-hast/lib/handlers/link-reference.js
function linkReference(state, node) {
  const id = String(node.identifier).toUpperCase();
  const definition = state.definitionById.get(id);
  if (!definition) {
    return revert(state, node);
  }
  const properties = { href: normalizeUri(definition.url || "") };
  if (definition.title !== null && definition.title !== undefined) {
    properties.title = definition.title;
  }
  const result = {
    type: "element",
    tagName: "a",
    properties,
    children: state.all(node)
  };
  state.patch(node, result);
  return state.applyData(node, result);
}

// node_modules/mdast-util-to-hast/lib/handlers/link.js
function link2(state, node) {
  const properties = { href: normalizeUri(node.url) };
  if (node.title !== null && node.title !== undefined) {
    properties.title = node.title;
  }
  const result = {
    type: "element",
    tagName: "a",
    properties,
    children: state.all(node)
  };
  state.patch(node, result);
  return state.applyData(node, result);
}

// node_modules/mdast-util-to-hast/lib/handlers/list-item.js
function listItem(state, node, parent) {
  const results = state.all(node);
  const loose = parent ? listLoose(parent) : listItemLoose(node);
  const properties = {};
  const children = [];
  if (typeof node.checked === "boolean") {
    const head = results[0];
    let paragraph;
    if (head && head.type === "element" && head.tagName === "p") {
      paragraph = head;
    } else {
      paragraph = { type: "element", tagName: "p", properties: {}, children: [] };
      results.unshift(paragraph);
    }
    if (paragraph.children.length > 0) {
      paragraph.children.unshift({ type: "text", value: " " });
    }
    paragraph.children.unshift({
      type: "element",
      tagName: "input",
      properties: { type: "checkbox", checked: node.checked, disabled: true },
      children: []
    });
    properties.className = ["task-list-item"];
  }
  let index = -1;
  while (++index < results.length) {
    const child = results[index];
    if (loose || index !== 0 || child.type !== "element" || child.tagName !== "p") {
      children.push({ type: "text", value: `
` });
    }
    if (child.type === "element" && child.tagName === "p" && !loose) {
      children.push(...child.children);
    } else {
      children.push(child);
    }
  }
  const tail = results[results.length - 1];
  if (tail && (loose || tail.type !== "element" || tail.tagName !== "p")) {
    children.push({ type: "text", value: `
` });
  }
  const result = { type: "element", tagName: "li", properties, children };
  state.patch(node, result);
  return state.applyData(node, result);
}
function listLoose(node) {
  let loose = false;
  if (node.type === "list") {
    loose = node.spread || false;
    const { children } = node;
    let index = -1;
    while (!loose && ++index < children.length) {
      loose = listItemLoose(children[index]);
    }
  }
  return loose;
}
function listItemLoose(node) {
  const { spread } = node;
  return spread === null || spread === undefined ? node.children.length > 1 : spread;
}

// node_modules/mdast-util-to-hast/lib/handlers/list.js
function list3(state, node) {
  const properties = {};
  const results = state.all(node);
  let index = -1;
  if (typeof node.start === "number" && node.start !== 1) {
    properties.start = node.start;
  }
  while (++index < results.length) {
    const child = results[index];
    if (child.type === "element" && child.tagName === "li" && child.properties && Array.isArray(child.properties.className) && child.properties.className.includes("task-list-item")) {
      properties.className = ["contains-task-list"];
      break;
    }
  }
  const result = {
    type: "element",
    tagName: node.ordered ? "ol" : "ul",
    properties,
    children: state.wrap(results, true)
  };
  state.patch(node, result);
  return state.applyData(node, result);
}

// node_modules/mdast-util-to-hast/lib/handlers/paragraph.js
function paragraph(state, node) {
  const result = {
    type: "element",
    tagName: "p",
    properties: {},
    children: state.all(node)
  };
  state.patch(node, result);
  return state.applyData(node, result);
}

// node_modules/mdast-util-to-hast/lib/handlers/root.js
function root3(state, node) {
  const result = { type: "root", children: state.wrap(state.all(node)) };
  state.patch(node, result);
  return state.applyData(node, result);
}

// node_modules/mdast-util-to-hast/lib/handlers/strong.js
function strong(state, node) {
  const result = {
    type: "element",
    tagName: "strong",
    properties: {},
    children: state.all(node)
  };
  state.patch(node, result);
  return state.applyData(node, result);
}

// node_modules/mdast-util-to-hast/lib/handlers/table.js
function table(state, node) {
  const rows = state.all(node);
  const firstRow = rows.shift();
  const tableContent = [];
  if (firstRow) {
    const head = {
      type: "element",
      tagName: "thead",
      properties: {},
      children: state.wrap([firstRow], true)
    };
    state.patch(node.children[0], head);
    tableContent.push(head);
  }
  if (rows.length > 0) {
    const body = {
      type: "element",
      tagName: "tbody",
      properties: {},
      children: state.wrap(rows, true)
    };
    const start = pointStart(node.children[1]);
    const end = pointEnd(node.children[node.children.length - 1]);
    if (start && end)
      body.position = { start, end };
    tableContent.push(body);
  }
  const result = {
    type: "element",
    tagName: "table",
    properties: {},
    children: state.wrap(tableContent, true)
  };
  state.patch(node, result);
  return state.applyData(node, result);
}

// node_modules/mdast-util-to-hast/lib/handlers/table-row.js
function tableRow(state, node, parent) {
  const siblings = parent ? parent.children : undefined;
  const rowIndex = siblings ? siblings.indexOf(node) : 1;
  const tagName = rowIndex === 0 ? "th" : "td";
  const align = parent && parent.type === "table" ? parent.align : undefined;
  const length = align ? align.length : node.children.length;
  let cellIndex = -1;
  const cells = [];
  while (++cellIndex < length) {
    const cell = node.children[cellIndex];
    const properties = {};
    const alignValue = align ? align[cellIndex] : undefined;
    if (alignValue) {
      properties.align = alignValue;
    }
    let result = { type: "element", tagName, properties, children: [] };
    if (cell) {
      result.children = state.all(cell);
      state.patch(cell, result);
      result = state.applyData(cell, result);
    }
    cells.push(result);
  }
  const result = {
    type: "element",
    tagName: "tr",
    properties: {},
    children: state.wrap(cells, true)
  };
  state.patch(node, result);
  return state.applyData(node, result);
}

// node_modules/mdast-util-to-hast/lib/handlers/table-cell.js
function tableCell(state, node) {
  const result = {
    type: "element",
    tagName: "td",
    properties: {},
    children: state.all(node)
  };
  state.patch(node, result);
  return state.applyData(node, result);
}

// node_modules/trim-lines/index.js
var tab = 9;
var space = 32;
function trimLines(value) {
  const source = String(value);
  const search = /\r?\n|\r/g;
  let match = search.exec(source);
  let last = 0;
  const lines = [];
  while (match) {
    lines.push(trimLine(source.slice(last, match.index), last > 0, true), match[0]);
    last = match.index + match[0].length;
    match = search.exec(source);
  }
  lines.push(trimLine(source.slice(last), last > 0, false));
  return lines.join("");
}
function trimLine(value, start, end) {
  let startIndex = 0;
  let endIndex = value.length;
  if (start) {
    let code = value.codePointAt(startIndex);
    while (code === tab || code === space) {
      startIndex++;
      code = value.codePointAt(startIndex);
    }
  }
  if (end) {
    let code = value.codePointAt(endIndex - 1);
    while (code === tab || code === space) {
      endIndex--;
      code = value.codePointAt(endIndex - 1);
    }
  }
  return endIndex > startIndex ? value.slice(startIndex, endIndex) : "";
}

// node_modules/mdast-util-to-hast/lib/handlers/text.js
function text5(state, node) {
  const result = { type: "text", value: trimLines(String(node.value)) };
  state.patch(node, result);
  return state.applyData(node, result);
}

// node_modules/mdast-util-to-hast/lib/handlers/thematic-break.js
function thematicBreak2(state, node) {
  const result = {
    type: "element",
    tagName: "hr",
    properties: {},
    children: []
  };
  state.patch(node, result);
  return state.applyData(node, result);
}

// node_modules/mdast-util-to-hast/lib/handlers/index.js
var handlers2 = {
  blockquote,
  break: hardBreak,
  code,
  delete: strikethrough,
  emphasis,
  footnoteReference: footnoteReference2,
  heading,
  html: html5,
  imageReference,
  image,
  inlineCode,
  linkReference,
  link: link2,
  listItem,
  list: list3,
  paragraph,
  root: root3,
  strong,
  table,
  tableCell,
  tableRow,
  text: text5,
  thematicBreak: thematicBreak2,
  toml: ignore,
  yaml: ignore,
  definition: ignore,
  footnoteDefinition: ignore
};
function ignore() {
  return;
}

// node_modules/mdast-util-to-hast/lib/state.js
var own6 = {}.hasOwnProperty;
var emptyOptions3 = {};
function createState(tree, options) {
  const settings = options || emptyOptions3;
  const definitionById = new Map;
  const footnoteById = new Map;
  const footnoteCounts = new Map;
  const handlers = { ...handlers2, ...settings.handlers };
  const state = {
    all,
    applyData,
    definitionById,
    footnoteById,
    footnoteCounts,
    footnoteOrder: [],
    handlers,
    one,
    options: settings,
    patch: patch2,
    wrap: wrap3
  };
  visit(tree, function(node) {
    if (node.type === "definition" || node.type === "footnoteDefinition") {
      const id = String(node.identifier).toUpperCase();
      if (node.type === "definition") {
        if (!definitionById.has(id)) {
          definitionById.set(id, node);
        }
      } else if (!footnoteById.has(id)) {
        footnoteById.set(id, node);
      }
    }
  });
  return state;
  function one(node, parent) {
    const { type } = node;
    const handle = state.handlers[type];
    if (own6.call(state.handlers, type) && handle) {
      return handle(state, node, parent);
    }
    if (state.options.passThrough && state.options.passThrough.includes(type)) {
      if ("children" in node) {
        const { children, ...shallow } = node;
        return { ...esm_default(shallow), children: state.all(node) };
      }
      return esm_default(node);
    }
    const unknown = state.options.unknownHandler || defaultUnknownHandler;
    return unknown(state, node, parent);
  }
  function all(parent) {
    const values = [];
    if ("children" in parent) {
      const nodes = parent.children;
      let index = -1;
      while (++index < nodes.length) {
        const result = state.one(nodes[index], parent);
        if (result) {
          if (index && nodes[index - 1].type === "break") {
            if (!Array.isArray(result) && result.type === "text") {
              result.value = trimMarkdownSpaceStart(result.value);
            }
            if (!Array.isArray(result) && result.type === "element") {
              const head = result.children[0];
              if (head && head.type === "text") {
                head.value = trimMarkdownSpaceStart(head.value);
              }
            }
          }
          if (Array.isArray(result)) {
            values.push(...result);
          } else {
            values.push(result);
          }
        }
      }
    }
    return values;
  }
}
function patch2(from, to) {
  if (from.position)
    to.position = position2(from);
}
function applyData(from, to) {
  let result = to;
  if (from && from.data) {
    const { hChildren, hName, hProperties } = from.data;
    if (typeof hName === "string") {
      if (result.type === "element") {
        result.tagName = hName;
      } else {
        const children = "children" in result ? result.children : [result];
        result = { type: "element", tagName: hName, properties: {}, children };
      }
    }
    if (result.type === "element" && hProperties) {
      Object.assign(result.properties, esm_default(hProperties));
    }
    if ("children" in result && result.children && hChildren !== null && hChildren !== undefined) {
      result.children = hChildren;
    }
  }
  return result;
}
function defaultUnknownHandler(state, node) {
  const data = node.data || {};
  const result = "value" in node && !(own6.call(data, "hProperties") || own6.call(data, "hChildren")) ? { type: "text", value: node.value } : {
    type: "element",
    tagName: "div",
    properties: {},
    children: state.all(node)
  };
  state.patch(node, result);
  return state.applyData(node, result);
}
function wrap3(nodes, loose) {
  const result = [];
  let index = -1;
  if (loose) {
    result.push({ type: "text", value: `
` });
  }
  while (++index < nodes.length) {
    if (index)
      result.push({ type: "text", value: `
` });
    result.push(nodes[index]);
  }
  if (loose && nodes.length > 0) {
    result.push({ type: "text", value: `
` });
  }
  return result;
}
function trimMarkdownSpaceStart(value) {
  let index = 0;
  let code = value.charCodeAt(index);
  while (code === 9 || code === 32) {
    index++;
    code = value.charCodeAt(index);
  }
  return value.slice(index);
}

// node_modules/mdast-util-to-hast/lib/index.js
function toHast(tree, options) {
  const state = createState(tree, options);
  const node = state.one(tree, undefined);
  const foot = footer(state);
  const result = Array.isArray(node) ? { type: "root", children: node } : node || { type: "root", children: [] };
  if (foot) {
    ok("children" in result);
    result.children.push({ type: "text", value: `
` }, foot);
  }
  return result;
}
// node_modules/micromark-extension-gfm-autolink-literal/lib/syntax.js
var wwwPrefix = {
  tokenize: tokenizeWwwPrefix,
  partial: true
};
var domain = {
  tokenize: tokenizeDomain,
  partial: true
};
var path = {
  tokenize: tokenizePath,
  partial: true
};
var trail = {
  tokenize: tokenizeTrail,
  partial: true
};
var emailDomainDotTrail = {
  tokenize: tokenizeEmailDomainDotTrail,
  partial: true
};
var wwwAutolink = {
  name: "wwwAutolink",
  tokenize: tokenizeWwwAutolink,
  previous: previousWww
};
var protocolAutolink = {
  name: "protocolAutolink",
  tokenize: tokenizeProtocolAutolink,
  previous: previousProtocol
};
var emailAutolink = {
  name: "emailAutolink",
  tokenize: tokenizeEmailAutolink,
  previous: previousEmail
};
var text6 = {};
function gfmAutolinkLiteral() {
  return {
    text: text6
  };
}
var code2 = 48;
while (code2 < 123) {
  text6[code2] = emailAutolink;
  code2++;
  if (code2 === 58)
    code2 = 65;
  else if (code2 === 91)
    code2 = 97;
}
text6[43] = emailAutolink;
text6[45] = emailAutolink;
text6[46] = emailAutolink;
text6[95] = emailAutolink;
text6[72] = [emailAutolink, protocolAutolink];
text6[104] = [emailAutolink, protocolAutolink];
text6[87] = [emailAutolink, wwwAutolink];
text6[119] = [emailAutolink, wwwAutolink];
function tokenizeEmailAutolink(effects, ok, nok) {
  const self2 = this;
  let dot;
  let data;
  return start;
  function start(code) {
    if (!gfmAtext(code) || !previousEmail.call(self2, self2.previous) || previousUnbalanced(self2.events)) {
      return nok(code);
    }
    effects.enter("literalAutolink");
    effects.enter("literalAutolinkEmail");
    return atext(code);
  }
  function atext(code) {
    if (gfmAtext(code)) {
      effects.consume(code);
      return atext;
    }
    if (code === 64) {
      effects.consume(code);
      return emailDomain;
    }
    return nok(code);
  }
  function emailDomain(code) {
    if (code === 46) {
      return effects.check(emailDomainDotTrail, emailDomainAfter, emailDomainDot)(code);
    }
    if (code === 45 || code === 95 || asciiAlphanumeric(code)) {
      data = true;
      effects.consume(code);
      return emailDomain;
    }
    return emailDomainAfter(code);
  }
  function emailDomainDot(code) {
    effects.consume(code);
    dot = true;
    return emailDomain;
  }
  function emailDomainAfter(code) {
    if (data && dot && asciiAlpha(self2.previous)) {
      effects.exit("literalAutolinkEmail");
      effects.exit("literalAutolink");
      return ok(code);
    }
    return nok(code);
  }
}
function tokenizeWwwAutolink(effects, ok, nok) {
  const self2 = this;
  return wwwStart;
  function wwwStart(code) {
    if (code !== 87 && code !== 119 || !previousWww.call(self2, self2.previous) || previousUnbalanced(self2.events)) {
      return nok(code);
    }
    effects.enter("literalAutolink");
    effects.enter("literalAutolinkWww");
    return effects.check(wwwPrefix, effects.attempt(domain, effects.attempt(path, wwwAfter), nok), nok)(code);
  }
  function wwwAfter(code) {
    effects.exit("literalAutolinkWww");
    effects.exit("literalAutolink");
    return ok(code);
  }
}
function tokenizeProtocolAutolink(effects, ok, nok) {
  const self2 = this;
  let buffer = "";
  let seen = false;
  return protocolStart;
  function protocolStart(code) {
    if ((code === 72 || code === 104) && previousProtocol.call(self2, self2.previous) && !previousUnbalanced(self2.events)) {
      effects.enter("literalAutolink");
      effects.enter("literalAutolinkHttp");
      buffer += String.fromCodePoint(code);
      effects.consume(code);
      return protocolPrefixInside;
    }
    return nok(code);
  }
  function protocolPrefixInside(code) {
    if (asciiAlpha(code) && buffer.length < 5) {
      buffer += String.fromCodePoint(code);
      effects.consume(code);
      return protocolPrefixInside;
    }
    if (code === 58) {
      const protocol = buffer.toLowerCase();
      if (protocol === "http" || protocol === "https") {
        effects.consume(code);
        return protocolSlashesInside;
      }
    }
    return nok(code);
  }
  function protocolSlashesInside(code) {
    if (code === 47) {
      effects.consume(code);
      if (seen) {
        return afterProtocol;
      }
      seen = true;
      return protocolSlashesInside;
    }
    return nok(code);
  }
  function afterProtocol(code) {
    return code === null || asciiControl(code) || markdownLineEndingOrSpace(code) || unicodeWhitespace(code) || unicodePunctuation(code) ? nok(code) : effects.attempt(domain, effects.attempt(path, protocolAfter), nok)(code);
  }
  function protocolAfter(code) {
    effects.exit("literalAutolinkHttp");
    effects.exit("literalAutolink");
    return ok(code);
  }
}
function tokenizeWwwPrefix(effects, ok, nok) {
  let size = 0;
  return wwwPrefixInside;
  function wwwPrefixInside(code) {
    if ((code === 87 || code === 119) && size < 3) {
      size++;
      effects.consume(code);
      return wwwPrefixInside;
    }
    if (code === 46 && size === 3) {
      effects.consume(code);
      return wwwPrefixAfter;
    }
    return nok(code);
  }
  function wwwPrefixAfter(code) {
    return code === null ? nok(code) : ok(code);
  }
}
function tokenizeDomain(effects, ok, nok) {
  let underscoreInLastSegment;
  let underscoreInLastLastSegment;
  let seen;
  return domainInside;
  function domainInside(code) {
    if (code === 46 || code === 95) {
      return effects.check(trail, domainAfter, domainAtPunctuation)(code);
    }
    if (code === null || markdownLineEndingOrSpace(code) || unicodeWhitespace(code) || code !== 45 && unicodePunctuation(code)) {
      return domainAfter(code);
    }
    seen = true;
    effects.consume(code);
    return domainInside;
  }
  function domainAtPunctuation(code) {
    if (code === 95) {
      underscoreInLastSegment = true;
    } else {
      underscoreInLastLastSegment = underscoreInLastSegment;
      underscoreInLastSegment = undefined;
    }
    effects.consume(code);
    return domainInside;
  }
  function domainAfter(code) {
    if (underscoreInLastLastSegment || underscoreInLastSegment || !seen) {
      return nok(code);
    }
    return ok(code);
  }
}
function tokenizePath(effects, ok) {
  let sizeOpen = 0;
  let sizeClose = 0;
  return pathInside;
  function pathInside(code) {
    if (code === 40) {
      sizeOpen++;
      effects.consume(code);
      return pathInside;
    }
    if (code === 41 && sizeClose < sizeOpen) {
      return pathAtPunctuation(code);
    }
    if (code === 33 || code === 34 || code === 38 || code === 39 || code === 41 || code === 42 || code === 44 || code === 46 || code === 58 || code === 59 || code === 60 || code === 63 || code === 93 || code === 95 || code === 126) {
      return effects.check(trail, ok, pathAtPunctuation)(code);
    }
    if (code === null || markdownLineEndingOrSpace(code) || unicodeWhitespace(code)) {
      return ok(code);
    }
    effects.consume(code);
    return pathInside;
  }
  function pathAtPunctuation(code) {
    if (code === 41) {
      sizeClose++;
    }
    effects.consume(code);
    return pathInside;
  }
}
function tokenizeTrail(effects, ok, nok) {
  return trail;
  function trail(code) {
    if (code === 33 || code === 34 || code === 39 || code === 41 || code === 42 || code === 44 || code === 46 || code === 58 || code === 59 || code === 63 || code === 95 || code === 126) {
      effects.consume(code);
      return trail;
    }
    if (code === 38) {
      effects.consume(code);
      return trailCharacterReferenceStart;
    }
    if (code === 93) {
      effects.consume(code);
      return trailBracketAfter;
    }
    if (code === 60 || code === null || markdownLineEndingOrSpace(code) || unicodeWhitespace(code)) {
      return ok(code);
    }
    return nok(code);
  }
  function trailBracketAfter(code) {
    if (code === null || code === 40 || code === 91 || markdownLineEndingOrSpace(code) || unicodeWhitespace(code)) {
      return ok(code);
    }
    return trail(code);
  }
  function trailCharacterReferenceStart(code) {
    return asciiAlpha(code) ? trailCharacterReferenceInside(code) : nok(code);
  }
  function trailCharacterReferenceInside(code) {
    if (code === 59) {
      effects.consume(code);
      return trail;
    }
    if (asciiAlpha(code)) {
      effects.consume(code);
      return trailCharacterReferenceInside;
    }
    return nok(code);
  }
}
function tokenizeEmailDomainDotTrail(effects, ok, nok) {
  return start;
  function start(code) {
    effects.consume(code);
    return after;
  }
  function after(code) {
    return asciiAlphanumeric(code) ? nok(code) : ok(code);
  }
}
function previousWww(code) {
  return code === null || code === 40 || code === 42 || code === 95 || code === 91 || code === 93 || code === 126 || markdownLineEndingOrSpace(code);
}
function previousProtocol(code) {
  return !asciiAlpha(code);
}
function previousEmail(code) {
  return !(code === 47 || gfmAtext(code));
}
function gfmAtext(code) {
  return code === 43 || code === 45 || code === 46 || code === 95 || asciiAlphanumeric(code);
}
function previousUnbalanced(events) {
  let index = events.length;
  let result = false;
  while (index--) {
    const token = events[index][1];
    if ((token.type === "labelLink" || token.type === "labelImage") && !token._balanced) {
      result = true;
      break;
    }
    if (token._gfmAutolinkLiteralWalkedInto) {
      result = false;
      break;
    }
  }
  if (events.length > 0 && !result) {
    events[events.length - 1][1]._gfmAutolinkLiteralWalkedInto = true;
  }
  return result;
}
// node_modules/micromark-extension-gfm-footnote/lib/syntax.js
var indent = {
  tokenize: tokenizeIndent2,
  partial: true
};
function gfmFootnote() {
  return {
    document: {
      [91]: {
        name: "gfmFootnoteDefinition",
        tokenize: tokenizeDefinitionStart,
        continuation: {
          tokenize: tokenizeDefinitionContinuation
        },
        exit: gfmFootnoteDefinitionEnd
      }
    },
    text: {
      [91]: {
        name: "gfmFootnoteCall",
        tokenize: tokenizeGfmFootnoteCall
      },
      [93]: {
        name: "gfmPotentialFootnoteCall",
        add: "after",
        tokenize: tokenizePotentialGfmFootnoteCall,
        resolveTo: resolveToPotentialGfmFootnoteCall
      }
    }
  };
}
function tokenizePotentialGfmFootnoteCall(effects, ok, nok) {
  const self2 = this;
  let index = self2.events.length;
  const defined = self2.parser.gfmFootnotes || (self2.parser.gfmFootnotes = []);
  let labelStart;
  while (index--) {
    const token = self2.events[index][1];
    if (token.type === "labelImage") {
      labelStart = token;
      break;
    }
    if (token.type === "gfmFootnoteCall" || token.type === "labelLink" || token.type === "label" || token.type === "image" || token.type === "link") {
      break;
    }
  }
  return start;
  function start(code) {
    if (!labelStart || !labelStart._balanced) {
      return nok(code);
    }
    const id = normalizeIdentifier(self2.sliceSerialize({
      start: labelStart.end,
      end: self2.now()
    }));
    if (id.codePointAt(0) !== 94 || !defined.includes(id.slice(1))) {
      return nok(code);
    }
    effects.enter("gfmFootnoteCallLabelMarker");
    effects.consume(code);
    effects.exit("gfmFootnoteCallLabelMarker");
    return ok(code);
  }
}
function resolveToPotentialGfmFootnoteCall(events, context) {
  let index = events.length;
  let labelStart;
  while (index--) {
    if (events[index][1].type === "labelImage" && events[index][0] === "enter") {
      labelStart = events[index][1];
      break;
    }
  }
  events[index + 1][1].type = "data";
  events[index + 3][1].type = "gfmFootnoteCallLabelMarker";
  const call = {
    type: "gfmFootnoteCall",
    start: Object.assign({}, events[index + 3][1].start),
    end: Object.assign({}, events[events.length - 1][1].end)
  };
  const marker = {
    type: "gfmFootnoteCallMarker",
    start: Object.assign({}, events[index + 3][1].end),
    end: Object.assign({}, events[index + 3][1].end)
  };
  marker.end.column++;
  marker.end.offset++;
  marker.end._bufferIndex++;
  const string = {
    type: "gfmFootnoteCallString",
    start: Object.assign({}, marker.end),
    end: Object.assign({}, events[events.length - 1][1].start)
  };
  const chunk = {
    type: "chunkString",
    contentType: "string",
    start: Object.assign({}, string.start),
    end: Object.assign({}, string.end)
  };
  const replacement = [
    events[index + 1],
    events[index + 2],
    ["enter", call, context],
    events[index + 3],
    events[index + 4],
    ["enter", marker, context],
    ["exit", marker, context],
    ["enter", string, context],
    ["enter", chunk, context],
    ["exit", chunk, context],
    ["exit", string, context],
    events[events.length - 2],
    events[events.length - 1],
    ["exit", call, context]
  ];
  events.splice(index, events.length - index + 1, ...replacement);
  return events;
}
function tokenizeGfmFootnoteCall(effects, ok, nok) {
  const self2 = this;
  const defined = self2.parser.gfmFootnotes || (self2.parser.gfmFootnotes = []);
  let size = 0;
  let data;
  return start;
  function start(code) {
    effects.enter("gfmFootnoteCall");
    effects.enter("gfmFootnoteCallLabelMarker");
    effects.consume(code);
    effects.exit("gfmFootnoteCallLabelMarker");
    return callStart;
  }
  function callStart(code) {
    if (code !== 94)
      return nok(code);
    effects.enter("gfmFootnoteCallMarker");
    effects.consume(code);
    effects.exit("gfmFootnoteCallMarker");
    effects.enter("gfmFootnoteCallString");
    effects.enter("chunkString").contentType = "string";
    return callData;
  }
  function callData(code) {
    if (size > 999 || code === 93 && !data || code === null || code === 91 || markdownLineEndingOrSpace(code)) {
      return nok(code);
    }
    if (code === 93) {
      effects.exit("chunkString");
      const token = effects.exit("gfmFootnoteCallString");
      if (!defined.includes(normalizeIdentifier(self2.sliceSerialize(token)))) {
        return nok(code);
      }
      effects.enter("gfmFootnoteCallLabelMarker");
      effects.consume(code);
      effects.exit("gfmFootnoteCallLabelMarker");
      effects.exit("gfmFootnoteCall");
      return ok;
    }
    if (!markdownLineEndingOrSpace(code)) {
      data = true;
    }
    size++;
    effects.consume(code);
    return code === 92 ? callEscape : callData;
  }
  function callEscape(code) {
    if (code === 91 || code === 92 || code === 93) {
      effects.consume(code);
      size++;
      return callData;
    }
    return callData(code);
  }
}
function tokenizeDefinitionStart(effects, ok, nok) {
  const self2 = this;
  const defined = self2.parser.gfmFootnotes || (self2.parser.gfmFootnotes = []);
  let identifier;
  let size = 0;
  let data;
  return start;
  function start(code) {
    effects.enter("gfmFootnoteDefinition")._container = true;
    effects.enter("gfmFootnoteDefinitionLabel");
    effects.enter("gfmFootnoteDefinitionLabelMarker");
    effects.consume(code);
    effects.exit("gfmFootnoteDefinitionLabelMarker");
    return labelAtMarker;
  }
  function labelAtMarker(code) {
    if (code === 94) {
      effects.enter("gfmFootnoteDefinitionMarker");
      effects.consume(code);
      effects.exit("gfmFootnoteDefinitionMarker");
      effects.enter("gfmFootnoteDefinitionLabelString");
      effects.enter("chunkString").contentType = "string";
      return labelInside;
    }
    return nok(code);
  }
  function labelInside(code) {
    if (size > 999 || code === 93 && !data || code === null || code === 91 || markdownLineEndingOrSpace(code)) {
      return nok(code);
    }
    if (code === 93) {
      effects.exit("chunkString");
      const token = effects.exit("gfmFootnoteDefinitionLabelString");
      identifier = normalizeIdentifier(self2.sliceSerialize(token));
      effects.enter("gfmFootnoteDefinitionLabelMarker");
      effects.consume(code);
      effects.exit("gfmFootnoteDefinitionLabelMarker");
      effects.exit("gfmFootnoteDefinitionLabel");
      return labelAfter;
    }
    if (!markdownLineEndingOrSpace(code)) {
      data = true;
    }
    size++;
    effects.consume(code);
    return code === 92 ? labelEscape : labelInside;
  }
  function labelEscape(code) {
    if (code === 91 || code === 92 || code === 93) {
      effects.consume(code);
      size++;
      return labelInside;
    }
    return labelInside(code);
  }
  function labelAfter(code) {
    if (code === 58) {
      effects.enter("definitionMarker");
      effects.consume(code);
      effects.exit("definitionMarker");
      if (!defined.includes(identifier)) {
        defined.push(identifier);
      }
      return factorySpace(effects, whitespaceAfter, "gfmFootnoteDefinitionWhitespace");
    }
    return nok(code);
  }
  function whitespaceAfter(code) {
    return ok(code);
  }
}
function tokenizeDefinitionContinuation(effects, ok, nok) {
  return effects.check(blankLine, ok, effects.attempt(indent, ok, nok));
}
function gfmFootnoteDefinitionEnd(effects) {
  effects.exit("gfmFootnoteDefinition");
}
function tokenizeIndent2(effects, ok, nok) {
  const self2 = this;
  return factorySpace(effects, afterPrefix, "gfmFootnoteDefinitionIndent", 4 + 1);
  function afterPrefix(code) {
    const tail = self2.events[self2.events.length - 1];
    return tail && tail[1].type === "gfmFootnoteDefinitionIndent" && tail[2].sliceSerialize(tail[1], true).length === 4 ? ok(code) : nok(code);
  }
}
// node_modules/micromark-extension-gfm-strikethrough/lib/syntax.js
function gfmStrikethrough(options) {
  const options_ = options || {};
  let single = options_.singleTilde;
  const tokenizer = {
    name: "strikethrough",
    tokenize: tokenizeStrikethrough,
    resolveAll: resolveAllStrikethrough
  };
  if (single === null || single === undefined) {
    single = true;
  }
  return {
    text: {
      [126]: tokenizer
    },
    insideSpan: {
      null: [tokenizer]
    },
    attentionMarkers: {
      null: [126]
    }
  };
  function resolveAllStrikethrough(events, context) {
    let index = -1;
    while (++index < events.length) {
      if (events[index][0] === "enter" && events[index][1].type === "strikethroughSequenceTemporary" && events[index][1]._close) {
        let open = index;
        while (open--) {
          if (events[open][0] === "exit" && events[open][1].type === "strikethroughSequenceTemporary" && events[open][1]._open && events[index][1].end.offset - events[index][1].start.offset === events[open][1].end.offset - events[open][1].start.offset) {
            events[index][1].type = "strikethroughSequence";
            events[open][1].type = "strikethroughSequence";
            const strikethrough = {
              type: "strikethrough",
              start: Object.assign({}, events[open][1].start),
              end: Object.assign({}, events[index][1].end)
            };
            const text = {
              type: "strikethroughText",
              start: Object.assign({}, events[open][1].end),
              end: Object.assign({}, events[index][1].start)
            };
            const nextEvents = [["enter", strikethrough, context], ["enter", events[open][1], context], ["exit", events[open][1], context], ["enter", text, context]];
            const insideSpan = context.parser.constructs.insideSpan.null;
            if (insideSpan) {
              splice(nextEvents, nextEvents.length, 0, resolveAll(insideSpan, events.slice(open + 1, index), context));
            }
            splice(nextEvents, nextEvents.length, 0, [["exit", text, context], ["enter", events[index][1], context], ["exit", events[index][1], context], ["exit", strikethrough, context]]);
            splice(events, open - 1, index - open + 3, nextEvents);
            index = open + nextEvents.length - 2;
            break;
          }
        }
      }
    }
    index = -1;
    while (++index < events.length) {
      if (events[index][1].type === "strikethroughSequenceTemporary") {
        events[index][1].type = "data";
      }
    }
    return events;
  }
  function tokenizeStrikethrough(effects, ok, nok) {
    const previous = this.previous;
    const events = this.events;
    let size = 0;
    return start;
    function start(code) {
      if (previous === 126 && events[events.length - 1][1].type !== "characterEscape") {
        return nok(code);
      }
      effects.enter("strikethroughSequenceTemporary");
      return more(code);
    }
    function more(code) {
      const before = classifyCharacter(previous);
      if (code === 126) {
        if (size > 1)
          return nok(code);
        effects.consume(code);
        size++;
        return more;
      }
      if (size < 2 && !single)
        return nok(code);
      const token = effects.exit("strikethroughSequenceTemporary");
      const after = classifyCharacter(code);
      token._open = !after || after === 2 && Boolean(before);
      token._close = !before || before === 2 && Boolean(after);
      return ok(code);
    }
  }
}
// node_modules/micromark-extension-gfm-table/lib/edit-map.js
class EditMap2 {
  constructor() {
    this.map = [];
    this.index = new Map;
  }
  add(index, remove, add) {
    addImplementation2(this, index, remove, add);
  }
  consume(events) {
    this.map.sort(function(a, b) {
      return a[0] - b[0];
    });
    if (this.map.length === 0) {
      return;
    }
    let index = this.map.length;
    const vecs = [];
    while (index > 0) {
      index -= 1;
      vecs.push(events.slice(this.map[index][0] + this.map[index][1]), this.map[index][2]);
      events.length = this.map[index][0];
    }
    vecs.push(events.slice());
    events.length = 0;
    let slice = vecs.pop();
    while (slice) {
      for (const element of slice) {
        events.push(element);
      }
      slice = vecs.pop();
    }
    this.map.length = 0;
    this.index.clear();
  }
}
function addImplementation2(editMap, at, remove, add) {
  if (remove === 0 && add.length === 0) {
    return;
  }
  const existing = editMap.index.get(at);
  if (existing) {
    existing[1] += remove;
    existing[2].push(...add);
    return;
  }
  const change = [at, remove, add];
  editMap.map.push(change);
  editMap.index.set(at, change);
}

// node_modules/micromark-extension-gfm-table/lib/infer.js
function gfmTableAlign(events, index) {
  let inDelimiterRow = false;
  const align = [];
  while (index < events.length) {
    const event = events[index];
    if (inDelimiterRow) {
      if (event[0] === "enter") {
        if (event[1].type === "tableContent") {
          align.push(events[index + 1][1].type === "tableDelimiterMarker" ? "left" : "none");
        }
      } else if (event[1].type === "tableContent") {
        if (events[index - 1][1].type === "tableDelimiterMarker") {
          const alignIndex = align.length - 1;
          align[alignIndex] = align[alignIndex] === "left" ? "center" : "right";
        }
      } else if (event[1].type === "tableDelimiterRow") {
        break;
      }
    } else if (event[0] === "enter" && event[1].type === "tableDelimiterRow") {
      inDelimiterRow = true;
    }
    index += 1;
  }
  return align;
}

// node_modules/micromark-extension-gfm-table/lib/syntax.js
function gfmTable() {
  return {
    flow: {
      null: {
        name: "table",
        tokenize: tokenizeTable,
        resolveAll: resolveTable
      }
    }
  };
}
function tokenizeTable(effects, ok, nok) {
  const self2 = this;
  let size = 0;
  let sizeB = 0;
  let seen;
  return start;
  function start(code) {
    let index = self2.events.length - 1;
    while (index > -1) {
      const {
        type
      } = self2.events[index][1];
      if (type === "lineEnding" || type === "linePrefix") {
        index--;
      } else {
        break;
      }
    }
    const tail = index > -1 ? self2.events[index][1].type : null;
    const next = tail === "tableHead" || tail === "tableRow" ? bodyRowStart : headRowBefore;
    if (next === bodyRowStart && self2.parser.lazy[self2.now().line]) {
      return nok(code);
    }
    return next(code);
  }
  function headRowBefore(code) {
    effects.enter("tableHead");
    effects.enter("tableRow");
    return headRowStart(code);
  }
  function headRowStart(code) {
    if (code === 124) {
      return headRowBreak(code);
    }
    seen = true;
    sizeB += 1;
    return headRowBreak(code);
  }
  function headRowBreak(code) {
    if (code === null) {
      return nok(code);
    }
    if (markdownLineEnding(code)) {
      if (sizeB > 1) {
        sizeB = 0;
        self2.interrupt = true;
        effects.exit("tableRow");
        effects.enter("lineEnding");
        effects.consume(code);
        effects.exit("lineEnding");
        return headDelimiterStart;
      }
      return nok(code);
    }
    if (markdownSpace(code)) {
      return factorySpace(effects, headRowBreak, "whitespace")(code);
    }
    sizeB += 1;
    if (seen) {
      seen = false;
      size += 1;
    }
    if (code === 124) {
      effects.enter("tableCellDivider");
      effects.consume(code);
      effects.exit("tableCellDivider");
      seen = true;
      return headRowBreak;
    }
    effects.enter("data");
    return headRowData(code);
  }
  function headRowData(code) {
    if (code === null || code === 124 || markdownLineEndingOrSpace(code)) {
      effects.exit("data");
      return headRowBreak(code);
    }
    effects.consume(code);
    return code === 92 ? headRowEscape : headRowData;
  }
  function headRowEscape(code) {
    if (code === 92 || code === 124) {
      effects.consume(code);
      return headRowData;
    }
    return headRowData(code);
  }
  function headDelimiterStart(code) {
    self2.interrupt = false;
    if (self2.parser.lazy[self2.now().line]) {
      return nok(code);
    }
    effects.enter("tableDelimiterRow");
    seen = false;
    if (markdownSpace(code)) {
      return factorySpace(effects, headDelimiterBefore, "linePrefix", self2.parser.constructs.disable.null.includes("codeIndented") ? undefined : 4)(code);
    }
    return headDelimiterBefore(code);
  }
  function headDelimiterBefore(code) {
    if (code === 45 || code === 58) {
      return headDelimiterValueBefore(code);
    }
    if (code === 124) {
      seen = true;
      effects.enter("tableCellDivider");
      effects.consume(code);
      effects.exit("tableCellDivider");
      return headDelimiterCellBefore;
    }
    return headDelimiterNok(code);
  }
  function headDelimiterCellBefore(code) {
    if (markdownSpace(code)) {
      return factorySpace(effects, headDelimiterValueBefore, "whitespace")(code);
    }
    return headDelimiterValueBefore(code);
  }
  function headDelimiterValueBefore(code) {
    if (code === 58) {
      sizeB += 1;
      seen = true;
      effects.enter("tableDelimiterMarker");
      effects.consume(code);
      effects.exit("tableDelimiterMarker");
      return headDelimiterLeftAlignmentAfter;
    }
    if (code === 45) {
      sizeB += 1;
      return headDelimiterLeftAlignmentAfter(code);
    }
    if (code === null || markdownLineEnding(code)) {
      return headDelimiterCellAfter(code);
    }
    return headDelimiterNok(code);
  }
  function headDelimiterLeftAlignmentAfter(code) {
    if (code === 45) {
      effects.enter("tableDelimiterFiller");
      return headDelimiterFiller(code);
    }
    return headDelimiterNok(code);
  }
  function headDelimiterFiller(code) {
    if (code === 45) {
      effects.consume(code);
      return headDelimiterFiller;
    }
    if (code === 58) {
      seen = true;
      effects.exit("tableDelimiterFiller");
      effects.enter("tableDelimiterMarker");
      effects.consume(code);
      effects.exit("tableDelimiterMarker");
      return headDelimiterRightAlignmentAfter;
    }
    effects.exit("tableDelimiterFiller");
    return headDelimiterRightAlignmentAfter(code);
  }
  function headDelimiterRightAlignmentAfter(code) {
    if (markdownSpace(code)) {
      return factorySpace(effects, headDelimiterCellAfter, "whitespace")(code);
    }
    return headDelimiterCellAfter(code);
  }
  function headDelimiterCellAfter(code) {
    if (code === 124) {
      return headDelimiterBefore(code);
    }
    if (code === null || markdownLineEnding(code)) {
      if (!seen || size !== sizeB) {
        return headDelimiterNok(code);
      }
      effects.exit("tableDelimiterRow");
      effects.exit("tableHead");
      return ok(code);
    }
    return headDelimiterNok(code);
  }
  function headDelimiterNok(code) {
    return nok(code);
  }
  function bodyRowStart(code) {
    effects.enter("tableRow");
    return bodyRowBreak(code);
  }
  function bodyRowBreak(code) {
    if (code === 124) {
      effects.enter("tableCellDivider");
      effects.consume(code);
      effects.exit("tableCellDivider");
      return bodyRowBreak;
    }
    if (code === null || markdownLineEnding(code)) {
      effects.exit("tableRow");
      return ok(code);
    }
    if (markdownSpace(code)) {
      return factorySpace(effects, bodyRowBreak, "whitespace")(code);
    }
    effects.enter("data");
    return bodyRowData(code);
  }
  function bodyRowData(code) {
    if (code === null || code === 124 || markdownLineEndingOrSpace(code)) {
      effects.exit("data");
      return bodyRowBreak(code);
    }
    effects.consume(code);
    return code === 92 ? bodyRowEscape : bodyRowData;
  }
  function bodyRowEscape(code) {
    if (code === 92 || code === 124) {
      effects.consume(code);
      return bodyRowData;
    }
    return bodyRowData(code);
  }
}
function resolveTable(events, context) {
  let index = -1;
  let inFirstCellAwaitingPipe = true;
  let rowKind = 0;
  let lastCell = [0, 0, 0, 0];
  let cell = [0, 0, 0, 0];
  let afterHeadAwaitingFirstBodyRow = false;
  let lastTableEnd = 0;
  let currentTable;
  let currentBody;
  let currentCell;
  const map = new EditMap2;
  while (++index < events.length) {
    const event = events[index];
    const token = event[1];
    if (event[0] === "enter") {
      if (token.type === "tableHead") {
        afterHeadAwaitingFirstBodyRow = false;
        if (lastTableEnd !== 0) {
          flushTableEnd(map, context, lastTableEnd, currentTable, currentBody);
          currentBody = undefined;
          lastTableEnd = 0;
        }
        currentTable = {
          type: "table",
          start: Object.assign({}, token.start),
          end: Object.assign({}, token.end)
        };
        map.add(index, 0, [["enter", currentTable, context]]);
      } else if (token.type === "tableRow" || token.type === "tableDelimiterRow") {
        inFirstCellAwaitingPipe = true;
        currentCell = undefined;
        lastCell = [0, 0, 0, 0];
        cell = [0, index + 1, 0, 0];
        if (afterHeadAwaitingFirstBodyRow) {
          afterHeadAwaitingFirstBodyRow = false;
          currentBody = {
            type: "tableBody",
            start: Object.assign({}, token.start),
            end: Object.assign({}, token.end)
          };
          map.add(index, 0, [["enter", currentBody, context]]);
        }
        rowKind = token.type === "tableDelimiterRow" ? 2 : currentBody ? 3 : 1;
      } else if (rowKind && (token.type === "data" || token.type === "tableDelimiterMarker" || token.type === "tableDelimiterFiller")) {
        inFirstCellAwaitingPipe = false;
        if (cell[2] === 0) {
          if (lastCell[1] !== 0) {
            cell[0] = cell[1];
            currentCell = flushCell(map, context, lastCell, rowKind, undefined, currentCell);
            lastCell = [0, 0, 0, 0];
          }
          cell[2] = index;
        }
      } else if (token.type === "tableCellDivider") {
        if (inFirstCellAwaitingPipe) {
          inFirstCellAwaitingPipe = false;
        } else {
          if (lastCell[1] !== 0) {
            cell[0] = cell[1];
            currentCell = flushCell(map, context, lastCell, rowKind, undefined, currentCell);
          }
          lastCell = cell;
          cell = [lastCell[1], index, 0, 0];
        }
      }
    } else if (token.type === "tableHead") {
      afterHeadAwaitingFirstBodyRow = true;
      lastTableEnd = index;
    } else if (token.type === "tableRow" || token.type === "tableDelimiterRow") {
      lastTableEnd = index;
      if (lastCell[1] !== 0) {
        cell[0] = cell[1];
        currentCell = flushCell(map, context, lastCell, rowKind, index, currentCell);
      } else if (cell[1] !== 0) {
        currentCell = flushCell(map, context, cell, rowKind, index, currentCell);
      }
      rowKind = 0;
    } else if (rowKind && (token.type === "data" || token.type === "tableDelimiterMarker" || token.type === "tableDelimiterFiller")) {
      cell[3] = index;
    }
  }
  if (lastTableEnd !== 0) {
    flushTableEnd(map, context, lastTableEnd, currentTable, currentBody);
  }
  map.consume(context.events);
  index = -1;
  while (++index < context.events.length) {
    const event = context.events[index];
    if (event[0] === "enter" && event[1].type === "table") {
      event[1]._align = gfmTableAlign(context.events, index);
    }
  }
  return events;
}
function flushCell(map, context, range, rowKind, rowEnd, previousCell) {
  const groupName = rowKind === 1 ? "tableHeader" : rowKind === 2 ? "tableDelimiter" : "tableData";
  const valueName = "tableContent";
  if (range[0] !== 0) {
    previousCell.end = Object.assign({}, getPoint(context.events, range[0]));
    map.add(range[0], 0, [["exit", previousCell, context]]);
  }
  const now = getPoint(context.events, range[1]);
  previousCell = {
    type: groupName,
    start: Object.assign({}, now),
    end: Object.assign({}, now)
  };
  map.add(range[1], 0, [["enter", previousCell, context]]);
  if (range[2] !== 0) {
    const relatedStart = getPoint(context.events, range[2]);
    const relatedEnd = getPoint(context.events, range[3]);
    const valueToken = {
      type: valueName,
      start: Object.assign({}, relatedStart),
      end: Object.assign({}, relatedEnd)
    };
    map.add(range[2], 0, [["enter", valueToken, context]]);
    if (rowKind !== 2) {
      const start = context.events[range[2]];
      const end = context.events[range[3]];
      start[1].end = Object.assign({}, end[1].end);
      start[1].type = "chunkText";
      start[1].contentType = "text";
      if (range[3] > range[2] + 1) {
        const a = range[2] + 1;
        const b = range[3] - range[2] - 1;
        map.add(a, b, []);
      }
    }
    map.add(range[3] + 1, 0, [["exit", valueToken, context]]);
  }
  if (rowEnd !== undefined) {
    previousCell.end = Object.assign({}, getPoint(context.events, rowEnd));
    map.add(rowEnd, 0, [["exit", previousCell, context]]);
    previousCell = undefined;
  }
  return previousCell;
}
function flushTableEnd(map, context, index, table, tableBody) {
  const exits = [];
  const related = getPoint(context.events, index);
  if (tableBody) {
    tableBody.end = Object.assign({}, related);
    exits.push(["exit", tableBody, context]);
  }
  table.end = Object.assign({}, related);
  exits.push(["exit", table, context]);
  map.add(index + 1, 0, exits);
}
function getPoint(events, index) {
  const event = events[index];
  const side = event[0] === "enter" ? "start" : "end";
  return event[1][side];
}
// node_modules/micromark-extension-gfm-task-list-item/lib/syntax.js
var tasklistCheck = {
  name: "tasklistCheck",
  tokenize: tokenizeTasklistCheck
};
function gfmTaskListItem() {
  return {
    text: {
      [91]: tasklistCheck
    }
  };
}
function tokenizeTasklistCheck(effects, ok, nok) {
  const self2 = this;
  return open;
  function open(code) {
    if (self2.previous !== null || !self2._gfmTasklistFirstContentOfListItem) {
      return nok(code);
    }
    effects.enter("taskListCheck");
    effects.enter("taskListCheckMarker");
    effects.consume(code);
    effects.exit("taskListCheckMarker");
    return inside;
  }
  function inside(code) {
    if (markdownLineEndingOrSpace(code)) {
      effects.enter("taskListCheckValueUnchecked");
      effects.consume(code);
      effects.exit("taskListCheckValueUnchecked");
      return close;
    }
    if (code === 88 || code === 120) {
      effects.enter("taskListCheckValueChecked");
      effects.consume(code);
      effects.exit("taskListCheckValueChecked");
      return close;
    }
    return nok(code);
  }
  function close(code) {
    if (code === 93) {
      effects.enter("taskListCheckMarker");
      effects.consume(code);
      effects.exit("taskListCheckMarker");
      effects.exit("taskListCheck");
      return after;
    }
    return nok(code);
  }
  function after(code) {
    if (markdownLineEnding(code)) {
      return ok(code);
    }
    if (markdownSpace(code)) {
      return effects.check({
        tokenize: spaceThenNonSpace
      }, ok, nok)(code);
    }
    return nok(code);
  }
}
function spaceThenNonSpace(effects, ok, nok) {
  return factorySpace(effects, after, "whitespace");
  function after(code) {
    return code === null ? nok(code) : ok(code);
  }
}
// node_modules/micromark-extension-gfm/index.js
function gfm(options) {
  return combineExtensions([
    gfmAutolinkLiteral(),
    gfmFootnote(),
    gfmStrikethrough(options),
    gfmTable(),
    gfmTaskListItem()
  ]);
}

// figma/src/ui/markdown.ts
function htmlOf(text) {
  const tree = fromMarkdown(text, { extensions: [gfm()], mdastExtensions: [gfmFromMarkdown()] });
  return toHtml(sanitize(toHast(tree)));
}

// figma/src/ui/App.tsx
var _tmpl$4 = /* @__PURE__ */ template(`<div class=theirs><span class=name>Claude Code`);
var _tmpl$23 = /* @__PURE__ */ template(`<div class=pending><span class=spinner role=img>`);
var _tmpl$32 = /* @__PURE__ */ template(`<div class="reply interim">`);
var _tmpl$42 = /* @__PURE__ */ template(`<div class=reply>`);
var _tmpl$5 = /* @__PURE__ */ template(`<li><div class=mine><p class=message>`);
var _tmpl$6 = /* @__PURE__ */ template(`<kbd>`);
var _tmpl$7 = /* @__PURE__ */ template(`<p class=keys>`);
var _tmpl$8 = /* @__PURE__ */ template(`<form><textarea rows=1></textarea><!><!>`);
var _tmpl$9 = /* @__PURE__ */ template(`<button type=submit>`);
var _tmpl$10 = /* @__PURE__ */ template(`<div class=under><!><!>`);
var _tmpl$11 = /* @__PURE__ */ template(`<nav class=actions>`);
var _tmpl$12 = /* @__PURE__ */ template(`<button type=button>`);
var _tmpl$13 = /* @__PURE__ */ template(`<div class="theirs asking"><span class=name>Utsushi</span><p class=reply></p><div class=choices><button type=button class=cancel>`);
var _tmpl$14 = /* @__PURE__ */ template(`<span class=unknown>`);
var _tmpl$15 = /* @__PURE__ */ template(`<span class=runs role=status>`);
var _tmpl$16 = /* @__PURE__ */ template(`<span class=failed role=alert>`);
var _tmpl$17 = /* @__PURE__ */ template(`<span class=item-name>`);
var _tmpl$18 = /* @__PURE__ */ template(`<span class=item-does>`);
var _tmpl$19 = /* @__PURE__ */ template(`<span>`);
var _tmpl$20 = /* @__PURE__ */ template(`<header class=session><div class=looks><!><!>`);
var _tmpl$21 = /* @__PURE__ */ template(`<div class=grip aria-hidden=true>`);
var _tmpl$222 = /* @__PURE__ */ template(`<main><section class=talk><!><ol></ol><!></section><!><!>`);
var _tmpl$232 = /* @__PURE__ */ template(`<p role=status>`);
function Reply(props) {
  var _el$ = _tmpl$4();
  insert(_el$, createComponent(Show, {
    get when() {
      return props.entry.reply;
    },
    get fallback() {
      var _el$3 = _tmpl$23();
      var _el$4 = _el$3.firstChild;
      insert(_el$3, createComponent(Show, {
        get when() {
          return props.entry.interim;
        },
        children: (interim) => (() => {
          var _el$5 = _tmpl$32();
          effect2(() => htmlOf(interim()), (_v$) => {
            _el$5.innerHTML = _v$;
          });
          return _el$5;
        })()
      }), null);
      effect2(() => t("talk.working"), (_v$) => {
        setAttribute(_el$4, "aria-label", _v$);
      });
      return _el$3;
    },
    children: (reply) => (() => {
      var _el$6 = _tmpl$42();
      effect2(() => htmlOf(reply()), (_v$) => {
        _el$6.innerHTML = _v$;
      });
      return _el$6;
    })()
  }), null);
  return _el$;
}
function Exchange(props) {
  var _el$7 = _tmpl$5();
  var _el$8 = _el$7.firstChild;
  var _el$9 = _el$8.firstChild;
  insert(_el$9, () => {
    return props.entry.text;
  });
  insert(_el$7, createComponent(Reply, { get entry() {
    return props.entry;
  } }), null);
  return _el$7;
}
function breakLine(field) {
  field.setRangeText(`
`, field.selectionStart, field.selectionEnd, "end");
  field.blur();
  field.focus();
  field.dispatchEvent(new InputEvent("input", {
    bubbles: true,
    inputType: "insertLineBreak"
  }));
}
function KeyList(props) {
  return createComponent(For, {
    get each() {
      return props.keys;
    },
    children: (key, index) => [createComponent(Show, {
      get when() {
        return index() > 0;
      },
      get children() {
        return t("message.or");
      }
    }), (() => {
      var _el$10 = _tmpl$6();
      insert(_el$10, key);
      return _el$10;
    })()]
  });
}
function KeysHint() {
  const phrases = () => {
    const keys = keysShown();
    return [{
      keys: keys.send,
      does: t("message.toSend")
    }, {
      keys: keys.newline,
      does: t("message.forNewLine")
    }].filter((phrase) => phrase.keys.length > 0);
  };
  return createComponent(Show, {
    get when() {
      return keysUnread();
    },
    get fallback() {
      return createComponent(Show, {
        get when() {
          return phrases().length > 0;
        },
        get children() {
          var _el$11 = _tmpl$7();
          insert(_el$11, createComponent(For, {
            get each() {
              return phrases();
            },
            children: (phrase, index) => [
              memo(() => {
                return memo(() => {
                  return index() > 0;
                })() ? " · " : undefined;
              }),
              createComponent(KeyList, { get keys() {
                return phrase.keys;
              } }),
              " ",
              memo(() => {
                return phrase.does;
              })
            ]
          }));
          return _el$11;
        }
      });
    },
    children: (unread) => (() => {
      var _el$12 = _tmpl$7();
      insert(_el$12, () => {
        return t("message.unread", unread());
      });
      return _el$12;
    })()
  });
}
function Form(props) {
  const [words, setWords] = createSignal2("");
  const send = () => {
    const given = words();
    if (given.trim() === "")
      return;
    setWords("");
    props.act(given);
  };
  const submit = (event) => {
    event.preventDefault();
    send();
  };
  const press = (event) => {
    if (!props.byKeys)
      return;
    const action = actionOf(event);
    if (action === undefined)
      return;
    event.preventDefault();
    if (action === "send")
      send();
    else
      breakLine(event.currentTarget);
  };
  var _el$13 = _tmpl$8();
  var _el$14 = _el$13.firstChild;
  var _el$15 = _el$14.nextSibling;
  var _el$16 = _el$15.nextSibling;
  _el$13.addEventListener("submit", submit);
  _el$14._$$keydown = press;
  _el$14._$$input = (event) => setWords(event.currentTarget.value);
  insert(_el$13, (() => {
    var _c$ = memo(() => {
      return !!(!props.byKeys || keysShown().send.length === 0);
    });
    return () => {
      return _c$() ? (() => {
        var _el$17 = _tmpl$9();
        insert(_el$17, () => {
          return props.button;
        });
        return _el$17;
      })() : undefined;
    };
  })(), _el$15);
  insert(_el$13, (() => {
    var _c$2 = memo(() => {
      return !!props.byKeys;
    });
    return () => {
      return _c$2() ? (() => {
        var _el$18 = _tmpl$10();
        var _el$19 = _el$18.firstChild;
        var _el$20 = _el$19.nextSibling;
        insert(_el$18, () => {
          return props.under;
        }, _el$19);
        insert(_el$18, createComponent(KeysHint, {}), _el$20);
        return _el$18;
      })() : undefined;
    };
  })(), _el$16);
  effect2(() => {
    return {
      e: props.label,
      t: props.placeholder,
      a: words(),
      o: heldRead2()
    };
  }, ({ e, t, a, o }, _p$) => {
    e !== _p$?.e && setAttribute(_el$14, "aria-label", e);
    t !== _p$?.t && setAttribute(_el$14, "placeholder", t);
    (a !== _p$?.a || !o) && (_el$14.value = a ?? "");
  });
  return _el$13;
}
var ACTIONS = [{ label: "refactor" }, { label: "implement" }];
var [asking, setAsking] = createSignal2();
async function act(action) {
  const { layers, frames } = await ask("selection", {});
  if (layers.length === 0) {
    setAsking({
      action,
      frames
    });
    return;
  }
  setAsking(undefined);
  await send(t(`actions.sends.${action.label}`));
}
async function pick2(action, frame) {
  await ask("select", { layers: [frame.id] });
  await act(action);
}
function Actions() {
  var _el$21 = _tmpl$11();
  insert(_el$21, createComponent(For, {
    each: ACTIONS,
    children: (action) => (() => {
      var _el$22 = _tmpl$12();
      _el$22._$$click = () => void act(action);
      insert(_el$22, () => {
        return t(`actions.${action.label}`);
      });
      return _el$22;
    })()
  }));
  effect2(() => t("actions.label"), (_v$) => {
    setAttribute(_el$21, "aria-label", _v$);
  });
  return _el$21;
}
function Asking() {
  return memo(() => {
    return memo(() => {
      return !!asking();
    })() ? (() => {
      var _el$23 = _tmpl$13();
      var _el$24 = _el$23.firstChild;
      var _el$25 = _el$24.nextSibling;
      var _el$26 = _el$25.nextSibling;
      var _el$27 = _el$26.firstChild;
      insert(_el$25, () => {
        return t("actions.which", t(`actions.${asking().action.label}`));
      });
      insert(_el$26, createComponent(For, {
        get each() {
          return asking().frames;
        },
        children: (frame) => (() => {
          var _el$28 = _tmpl$12();
          _el$28._$$click = () => void pick2(asking().action, frame);
          insert(_el$28, () => {
            return frame.name;
          });
          return _el$28;
        })()
      }), _el$27);
      _el$27._$$click = () => setAsking(undefined);
      insert(_el$27, () => {
        return t("actions.cancel");
      });
      return _el$23;
    })() : undefined;
  });
}
function short(tokens) {
  return new Intl.NumberFormat("en", { notation: "compact" }).format(tokens);
}
var COMPACT_PAST = 85;
var COMMAND_WORDS = {
  compact: {
    name: "context.compact",
    does: "context.compactDoes",
    waits: "context.compactWaits",
    runs: "context.compacting"
  },
  clear: {
    name: "context.clear",
    does: "context.clearDoes",
    waits: "context.clearWaits",
    runs: "context.clearing"
  }
};
function UsedGauge() {
  return createComponent(Show, {
    get when() {
      return session2().context;
    },
    get fallback() {
      var _el$29 = _tmpl$14();
      insert(_el$29, () => {
        return t("context.unknown");
      });
      return _el$29;
    },
    children: (used) => {
      const isFull = () => used().percent > COMPACT_PAST;
      const text = () => `${short(used().tokens)} / ${short(used().window)}`;
      const said = () => t("context.said", text(), used().percent, isFull());
      return createComponent(Meter, {
        get "aria-label"() {
          return t("context.used");
        },
        get title() {
          return t("context.hint", said());
        },
        get value() {
          return used().tokens;
        },
        get max() {
          return used().window;
        },
        format: () => text(),
        getValueLabel: () => said(),
        get class() {
          return isFull() ? "gauge full" : "gauge";
        },
        get children() {
          return [createComponent(MeterTrack, {
            class: "track",
            get children() {
              return createComponent(MeterIndicator, { class: "fill" });
            }
          }), createComponent(MeterValue, { class: "figure" })];
        }
      });
    }
  });
}
function Session() {
  return [
    createComponent(Show, {
      get when() {
        return session2().running;
      },
      children: (running) => (() => {
        var _el$30 = _tmpl$15();
        insert(_el$30, (() => {
          var _c$3 = memo(() => {
            return !!session2().isBusy;
          });
          return () => {
            return _c$3() ? t(COMMAND_WORDS[running()].waits) : `${t(COMMAND_WORDS[running()].runs)}…`;
          };
        })());
        return _el$30;
      })()
    }),
    createComponent(Show, {
      get when() {
        return session2().failed;
      },
      children: (failed) => (() => {
        var _el$31 = _tmpl$16();
        insert(_el$31, failed);
        return _el$31;
      })()
    }),
    createComponent(Menu, {
      onAction: (value) => void command(value),
      get children() {
        return [createComponent(MenuTrigger, {
          get "aria-label"() {
            return t("context.menu");
          },
          class: "opener",
          get children() {
            return createComponent(UsedGauge, {});
          }
        }), createComponent(MenuContent, {
          class: "menu",
          get children() {
            return createComponent(For, {
              get each() {
                return Object.keys(COMMAND_WORDS);
              },
              children: (each) => createComponent(MenuItem, {
                value: each,
                get label() {
                  return t(COMMAND_WORDS[each].name);
                },
                get disabled() {
                  return session2().running !== undefined;
                },
                class: "item",
                get children() {
                  return [(() => {
                    var _el$32 = _tmpl$17();
                    insert(_el$32, () => {
                      return t(COMMAND_WORDS[each].name);
                    });
                    return _el$32;
                  })(), (() => {
                    var _el$33 = _tmpl$18();
                    insert(_el$33, () => {
                      return t(COMMAND_WORDS[each].does);
                    });
                    return _el$33;
                  })()];
                }
              })
            });
          }
        })];
      }
    })
  ];
}
function IconButton(props) {
  return createComponent(Tooltip, {
    type: "label",
    get children() {
      return [createComponent(TooltipTrigger, {
        get "aria-label"() {
          return props.label;
        },
        class: "icon-button",
        get onClick() {
          return props.onClick;
        },
        get children() {
          return [memo(() => {
            return props.children;
          }), createComponent(Show, {
            get when() {
              return props.code;
            },
            children: (code) => (() => {
              var _el$34 = _tmpl$19();
              insert(_el$34, code);
              return _el$34;
            })()
          })];
        }
      }), createComponent(TooltipContent, {
        class: "tooltip",
        get children() {
          return props.label;
        }
      })];
    }
  });
}
function Header() {
  const [inUse, turnScheme] = useScheme();
  const [language, turnLanguage] = useLanguage();
  const nameOfScheme = (name) => t(`header.${name}`);
  var _el$35 = _tmpl$20();
  var _el$36 = _el$35.firstChild;
  var _el$37 = _el$36.firstChild;
  var _el$38 = _el$37.nextSibling;
  insert(_el$35, (() => {
    var _c$4 = memo(() => {
      return status().is === "connected";
    });
    return () => {
      return _c$4() ? [createComponent(Session, {}), createComponent(IconButton, {
        get label() {
          return t("header.emptyTalk");
        },
        onClick: () => void emptyTalk(),
        get children() {
          return createComponent(Eraser2, {});
        }
      })] : undefined;
    };
  })(), _el$36);
  insert(_el$36, createComponent(IconButton, {
    get label() {
      return t("header.language", LANGUAGE_NAMES[language()], LANGUAGE_NAMES[nextLanguage(language())]);
    },
    get code() {
      return t("header.languageCode");
    },
    onClick: turnLanguage,
    get children() {
      return createComponent(Globe2, {});
    }
  }), _el$37);
  insert(_el$36, createComponent(IconButton, {
    get label() {
      return t("header.scheme", nameOfScheme(inUse()), nameOfScheme(nextScheme(inUse())));
    },
    onClick: turnScheme,
    get children() {
      return createComponent(Switch, { get children() {
        return [
          createComponent(Match, {
            get when() {
              return inUse() === "system";
            },
            get children() {
              return createComponent(Screen, {});
            }
          }),
          createComponent(Match, {
            get when() {
              return inUse() === "light";
            },
            get children() {
              return createComponent(Sun2, {});
            }
          }),
          createComponent(Match, {
            get when() {
              return inUse() === "dark";
            },
            get children() {
              return createComponent(Moon2, {});
            }
          })
        ];
      } });
    }
  }), _el$38);
  return _el$35;
}
function Grip() {
  const start = (event) => {
    const grip = event.currentTarget;
    grip.setPointerCapture(event.pointerId);
    const from = {
      x: event.screenX,
      y: event.screenY,
      width: innerWidth,
      height: innerHeight
    };
    const move = (moved) => void ask("resize", {
      width: Math.round(from.width + moved.screenX - from.x),
      height: Math.round(from.height + moved.screenY - from.y)
    });
    const end = () => {
      grip.removeEventListener("pointermove", move);
      grip.removeEventListener("pointerup", end);
    };
    grip.addEventListener("pointermove", move);
    grip.addEventListener("pointerup", end);
  };
  var _el$39 = _tmpl$21();
  _el$39._$$pointerdown = start;
  effect2(() => t("grip"), (_v$) => {
    setAttribute(_el$39, "title", _v$);
  });
  return _el$39;
}
function App() {
  let talk;
  createEffect2(() => [entries(), asking()], () => {
    talk.scrollTop = talk.scrollHeight;
  });
  return createComponent(Preferences, {
    preferences: [scheme],
    get children() {
      var _el$40 = _tmpl$222();
      var _el$41 = _el$40.firstChild;
      var _el$42 = _el$41.firstChild;
      var _el$43 = _el$42.nextSibling;
      var _el$44 = _el$43.nextSibling;
      var _el$45 = _el$41.nextSibling;
      var _el$46 = _el$45.nextSibling;
      insert(_el$40, createComponent(Header, {}), _el$41);
      ref(() => {
        return (element) => talk = element;
      }, _el$41);
      insert(_el$41, createComponent(Show, {
        get when() {
          return noticeOf(status());
        },
        children: (notice) => (() => {
          var _el$47 = _tmpl$232();
          insert(_el$47, notice);
          return _el$47;
        })()
      }), _el$42);
      insert(_el$41, (() => {
        var _c$5 = memo(() => {
          return status().is === "asking-key";
        });
        return () => {
          return _c$5() ? createComponent(Form, {
            get label() {
              return t("key.label");
            },
            get placeholder() {
              return t("key.placeholder");
            },
            get button() {
              return t("key.button");
            },
            act: giveKey
          }) : undefined;
        };
      })(), _el$43);
      insert(_el$43, createComponent(For, {
        get each() {
          return entries();
        },
        children: (entry) => createComponent(Exchange, { entry })
      }));
      insert(_el$41, createComponent(Asking, {}), _el$44);
      insert(_el$40, (() => {
        var _c$6 = memo(() => {
          return status().is === "connected";
        });
        return () => {
          return _c$6() ? createComponent(Form, {
            get label() {
              return t("message.label");
            },
            get placeholder() {
              return t("message.placeholder");
            },
            get button() {
              return t("message.button");
            },
            byKeys: true,
            get under() {
              return createComponent(Actions, {});
            },
            act: send
          }) : undefined;
        };
      })(), _el$45);
      insert(_el$40, createComponent(Grip, {}), _el$46);
      return _el$40;
    }
  });
}
delegateEvents([
  "input",
  "keydown",
  "click",
  "pointerdown"
]);

// figma/src/ui/index.tsx
render(() => createComponent(App, {}), document.body);
connect2();
