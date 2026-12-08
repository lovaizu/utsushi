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

// node_modules/@ui-sdk/core/dist/foundation/kernel/events.js
function isComposing(event) {
  const key = "nativeEvent" in event ? event.nativeEvent : event;
  return key.isComposing === true || key.keyCode === 229;
}
var init_events = () => {};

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
// node_modules/@solidjs/signals/dist/prod/core/identities.js
var names = new WeakMap;
var signalHook = null;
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
setEffectStatusNotify(notifyEffectStatus);

// node_modules/@solidjs/signals/dist/prod/store/types.js
var $TRACK = Symbol(0);
var $TARGET = Symbol(0);
var $PROXY = Symbol(0);
var $RECORD = Symbol(0);
var rawValues = new WeakSet;
var $THIN = Symbol(0);
var OBJECT_PROTO = Object.prototype;
var wrappableProtos = new WeakMap;

// node_modules/@solidjs/signals/dist/prod/signals.js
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
function createRenderEffect(e, t, r) {
  effect(e, t, undefined, r);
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
// node_modules/solid-js/dist/solid.js
var LIVE_SOURCE$1 = Symbol.for("solid.LiveSource");
var IS_DEV = false;
var $DEVCOMP = Symbol(0);
var NoHydrateContext = {
  id: Symbol("NoHydrateContext"),
  defaultValue: false
};
var sharedConfig = {
  hydrating: false,
  registry: undefined,
  done: false
};
var _createMemo;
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
var createRoot2 = createRoot;
var createRenderEffect2 = createRenderEffect;
var _fragments = new Map;
var _truncated = new Set;
var _revealSubs = new Set;
var _truncationRejectors = new Map;
function createComponent(Comp, props, name, loc) {
  return untrack(() => Comp(props || {}));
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
// node_modules/solid-js/dist/internal.js
var heldRead2 = heldRead;
var sharedConfig2 = sharedConfig;
// node_modules/@solidjs/web/dist/web.js
var $$SLOT = /* @__PURE__ */ Symbol("slot");
var $$INDEX = /* @__PURE__ */ Symbol("index");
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
function setAttribute(node, name, value) {
  if (isHydrating(node))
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
function className(node, value, prev) {
  if (typeof value === "number")
    value = "" + value;
  if (typeof prev === "number")
    prev = "" + prev;
  if (isHydrating(node)) {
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
function applyRef(r, element) {
  Array.isArray(r) ? r.flat(Infinity).forEach((f) => f && f(element)) : r(element);
}
function ref(fn, element) {
  const resolved = untrack(fn);
  runRefCallback(() => applyRef(resolved, element));
}
var SCOPE_OPTIONS = {
  scope: true
};
var hydrationRt = null;
var selectInsert = null;
var hostRt = null;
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
var assetRegistry = new Map;
var headMountedResources = new Set;
function isHydrating(node) {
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
  if (hydrationRt !== null && isHydrating(parent)) {
    if (value && value !== current) {
      const arr = Array.isArray(value);
      for (const n of arr ? value : [value]) {
        if (n && n.nodeType) {
          if (!isHydrating(n))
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
      if ((t === "string" || t === "number") && prev && prev.nodeType === 3 && isHydrating(prev))
        value[i] = prev;
    }
  }
  return value;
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
var RequestContext = Symbol();
var ENVELOPE = Symbol.for("solid.ResponseEnvelope");
var HREF = Symbol.for("solid.Href");
var SAFE_ERROR = Symbol.for("solid.SafeError");
var NULL_BODY_STATUSES = new Set([204, 205, 304]);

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

// node_modules/@ui-sdk/core/dist/index.js
init_events();

// node_modules/@ui-sdk/core/dist/foundation/platform/env.js
var isBrowser = typeof window !== "undefined" && typeof document !== "undefined";

// node_modules/@ui-sdk/core/dist/foundation/platform/platform.js
var platformOverride;
var apple;
function isApple() {
  if (platformOverride) {
    return platformOverride === "apple";
  }
  return apple ??= isBrowser && /Mac|iPhone|iPad|iPod/.test(navigator.platform || navigator.userAgent);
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

// figma/src/ui/state/conversation.ts
var [entries, setEntries] = createSignal2([]);
var [status, setStatus] = createSignal2({ is: "connecting" });
var key = "";
function noticeOf(status) {
  if (status.is === "connecting")
    return "Connecting to Claude Code…";
  if (status.is === "asking-key") {
    const refused = status.isRefused ? "Utsushi's server refused the key that the plugin kept. " : "";
    return `${refused}Paste the key that /utsushi:up gave in Claude Code.`;
  }
  if (status.is === "wrong-version") {
    return `${status.said}. Import the plugin again in the Figma desktop app, from the manifest that /utsushi:up named, and open it again.`;
  }
  if (status.is === "lost") {
    return `Utsushi's server stopped answering: ${status.said}. Run /utsushi:up in Claude Code in your project, then open this plugin again.`;
  }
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
  const answered = asked.ask === "capture" ? await ask("capture", { layers: asked.layers }) : await ask("images", { layers: asked.layers, pictures: asked.pictures });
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
  } else
    carry(event.data);
}
async function connect() {
  setStatus({ is: "connecting" });
  setEntries([]);
  const hello = await ask("hello", {});
  if (hello.key === null) {
    setStatus({ is: "asking-key", isRefused: false });
    return;
  }
  key = hello.key;
  try {
    for await (const event of events(key, hello.version, hello.file))
      hear(event);
    setStatus({ is: "lost", said: "the server ended the connection" });
  } catch (error) {
    setStatus(statusOf(error));
  }
}
async function giveKey(given) {
  await ask("keep-key", { key: given.trim() });
  await connect();
}
async function send(text) {
  const { file, layers } = await ask("selection", {});
  try {
    await post(key, { text, file, layers });
  } catch (error) {
    setStatus(statusOf(error));
  }
}

// figma/src/ui/App.tsx
var _tmpl$ = /* @__PURE__ */ template(`<div class=theirs><span class=name>Claude Code</span><p>`);
var _tmpl$2 = /* @__PURE__ */ template(`<li><div class=mine><p class=message>`);
var _tmpl$3 = /* @__PURE__ */ template(`<kbd>`);
var _tmpl$4 = /* @__PURE__ */ template(`<p class=keys>`);
var _tmpl$5 = /* @__PURE__ */ template(`<form><textarea rows=1></textarea><!><!>`);
var _tmpl$6 = /* @__PURE__ */ template(`<button type=submit>`);
var _tmpl$7 = /* @__PURE__ */ template(`<nav class=actions aria-label="Ask Claude Code">`);
var _tmpl$8 = /* @__PURE__ */ template(`<button type=button>`);
var _tmpl$9 = /* @__PURE__ */ template(`<div class="theirs asking"><span class=name>Utsushi</span><p class=reply></p><div class=choices><button type=button class=cancel>Cancel`);
var _tmpl$10 = /* @__PURE__ */ template(`<div class=grip title="Drag to resize"aria-hidden=true>`);
var _tmpl$11 = /* @__PURE__ */ template(`<main><section class=talk><!><ol></ol><!></section><!><!>`);
var _tmpl$12 = /* @__PURE__ */ template(`<p role=status>`);
function Reply(props) {
  const said = () => props.entry.reply ?? props.entry.interim;
  return createComponent(Show, {
    get when() {
      return said();
    },
    children: (text) => (() => {
      var _el$ = _tmpl$();
      var _el$2 = _el$.firstChild;
      var _el$3 = _el$2.nextSibling;
      insert(_el$3, text);
      effect2(() => readShallow(props.entry.reply === undefined ? "reply interim" : "reply"), (_v$, _$p) => {
        className(_el$3, _v$, _$p);
      });
      return _el$;
    })()
  });
}
function Exchange(props) {
  var _el$4 = _tmpl$2();
  var _el$5 = _el$4.firstChild;
  var _el$6 = _el$5.firstChild;
  ref(() => {
    return (element) => queueMicrotask(() => element.scrollIntoView({ block: "end" }));
  }, _el$4);
  insert(_el$6, () => {
    return props.entry.text;
  });
  insert(_el$4, createComponent(Reply, { get entry() {
    return props.entry;
  } }), null);
  return _el$4;
}
function breakLine(field) {
  field.setRangeText(`
`, field.selectionStart, field.selectionEnd, "end");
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
    children: (key, index) => [memo(() => {
      return memo(() => {
        return index() > 0;
      })() ? " or " : undefined;
    }), (() => {
      var _el$7 = _tmpl$3();
      insert(_el$7, key);
      return _el$7;
    })()]
  });
}
function KeysHint() {
  const phrases = () => {
    const keys = keysShown();
    return [{
      keys: keys.send,
      does: "to send"
    }, {
      keys: keys.newline,
      does: "for a new line"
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
          var _el$8 = _tmpl$4();
          insert(_el$8, createComponent(For, {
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
          return _el$8;
        }
      });
    },
    children: (unread) => (() => {
      var _el$9 = _tmpl$4();
      insert(_el$9, () => {
        return `Claude Code's keys can't be read, so the button sends: ${unread()}`;
      });
      return _el$9;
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
  var _el$10 = _tmpl$5();
  var _el$11 = _el$10.firstChild;
  var _el$12 = _el$11.nextSibling;
  var _el$13 = _el$12.nextSibling;
  _el$10.addEventListener("submit", submit);
  _el$11._$$keydown = press;
  _el$11._$$input = (event) => setWords(event.currentTarget.value);
  insert(_el$10, (() => {
    var _c$ = memo(() => {
      return !!(!props.byKeys || keysShown().send.length === 0);
    });
    return () => {
      return _c$() ? (() => {
        var _el$14 = _tmpl$6();
        insert(_el$14, () => {
          return props.button;
        });
        return _el$14;
      })() : undefined;
    };
  })(), _el$12);
  insert(_el$10, (() => {
    var _c$2 = memo(() => {
      return !!props.byKeys;
    });
    return () => {
      return _c$2() ? createComponent(KeysHint, {}) : undefined;
    };
  })(), _el$13);
  effect2(() => {
    return {
      e: props.label,
      t: props.placeholder,
      a: words(),
      o: heldRead2()
    };
  }, ({ e, t, a, o }, _p$) => {
    e !== _p$?.e && setAttribute(_el$11, "aria-label", e);
    t !== _p$?.t && setAttribute(_el$11, "placeholder", t);
    (a !== _p$?.a || !o) && (_el$11.value = a ?? "");
  });
  return _el$10;
}
var ACTIONS = [
  {
    label: "Check",
    words: "Check whether the selected layers follow this file's rules, and list each that doesn't."
  },
  {
    label: "Refactor",
    words: "Suggest how to tidy the variables, styles, and components of the selected layers."
  },
  {
    label: "Implement",
    words: "Write the selected layers as HTML and CSS."
  }
];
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
  await send(action.words);
}
async function pick(action, frame) {
  await ask("select", { layers: [frame.id] });
  await act(action);
}
function Actions() {
  var _el$15 = _tmpl$7();
  insert(_el$15, createComponent(For, {
    each: ACTIONS,
    children: (action) => (() => {
      var _el$16 = _tmpl$8();
      _el$16._$$click = () => void act(action);
      insert(_el$16, () => {
        return action.label;
      });
      return _el$16;
    })()
  }));
  return _el$15;
}
function Asking() {
  return memo(() => {
    return memo(() => {
      return !!asking();
    })() ? (() => {
      var _el$17 = _tmpl$9();
      var _el$18 = _el$17.firstChild;
      var _el$19 = _el$18.nextSibling;
      var _el$20 = _el$19.nextSibling;
      var _el$21 = _el$20.firstChild;
      ref(() => {
        return (element) => queueMicrotask(() => element.scrollIntoView({ block: "end" }));
      }, _el$17);
      insert(_el$19, () => {
        return `Which layers to ${asking().action.label.toLowerCase()}? Pick one, or select them in Figma.`;
      });
      insert(_el$20, createComponent(For, {
        get each() {
          return asking().frames;
        },
        children: (frame) => (() => {
          var _el$22 = _tmpl$8();
          _el$22._$$click = () => void pick(asking().action, frame);
          insert(_el$22, () => {
            return frame.name;
          });
          return _el$22;
        })()
      }), _el$21);
      _el$21._$$click = () => setAsking(undefined);
      return _el$17;
    })() : undefined;
  });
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
      width: from.width + moved.screenX - from.x,
      height: from.height + moved.screenY - from.y
    });
    const end = () => {
      grip.removeEventListener("pointermove", move);
      grip.removeEventListener("pointerup", end);
    };
    grip.addEventListener("pointermove", move);
    grip.addEventListener("pointerup", end);
  };
  var _el$23 = _tmpl$10();
  _el$23._$$pointerdown = start;
  return _el$23;
}
function App() {
  var _el$24 = _tmpl$11();
  var _el$25 = _el$24.firstChild;
  var _el$26 = _el$25.firstChild;
  var _el$27 = _el$26.nextSibling;
  var _el$28 = _el$27.nextSibling;
  var _el$29 = _el$25.nextSibling;
  var _el$30 = _el$29.nextSibling;
  insert(_el$25, createComponent(Show, {
    get when() {
      return noticeOf(status());
    },
    children: (notice) => (() => {
      var _el$31 = _tmpl$12();
      insert(_el$31, notice);
      return _el$31;
    })()
  }), _el$26);
  insert(_el$25, (() => {
    var _c$3 = memo(() => {
      return status().is === "asking-key";
    });
    return () => {
      return _c$3() ? createComponent(Form, {
        label: "Key",
        placeholder: "Paste the key",
        button: "Connect",
        act: giveKey
      }) : undefined;
    };
  })(), _el$27);
  insert(_el$27, createComponent(For, {
    get each() {
      return entries();
    },
    children: (entry) => createComponent(Exchange, { entry })
  }));
  insert(_el$25, createComponent(Asking, {}), _el$28);
  insert(_el$24, (() => {
    var _c$4 = memo(() => {
      return status().is === "connected";
    });
    return () => {
      return _c$4() ? [createComponent(Actions, {}), createComponent(Form, {
        label: "Message to Claude Code",
        placeholder: "Message",
        button: "Send",
        byKeys: true,
        act: send
      })] : undefined;
    };
  })(), _el$29);
  insert(_el$24, createComponent(Grip, {}), _el$30);
  return _el$24;
}
delegateEvents([
  "input",
  "keydown",
  "click",
  "pointerdown"
]);

// figma/src/ui/index.tsx
render(() => createComponent(App, {}), document.body);
connect();
