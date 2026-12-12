// The order of an organizing step, as docs/architecture.md's sequence S2 gives it: the step's place
// in the turn, the capture of the layers that it touches and of the file's variables and collections
// that it names, the images of their frames before it, its changes, the images after it, and the
// changes that take it back where its look changed, each asked of the plugin open in the file; and
// what the session hears of each end of a step.
import type { Answers, Change, StepAsk, UndoPart } from "../protocol";
import { capturedOf, type Captured } from "./design/capture";
import {
  changesOf,
  finishOf,
  framesOf,
  judged,
  layersToCapture,
  namesFileOwn,
  undoOf,
  withIds,
  type Judged,
  type Looks,
  type Order,
} from "./organize";
import { Unanswered, type Plugins } from "./plugins";

/** A step that isn't kept, named with what Claude Code does next. */
export class Unstepped extends Error {}

// The ids of what the changes made, as the part `undo` of a step of Figma's undo, where it names
// one, by each ref, where Figma made them all; or the refusal, where Figma lacks a font that they
// need, or failed, and made none.
async function madeIn(plugins: Plugins, file: string, changes: Change[], undo?: UndoPart) {
  const asked = undo === undefined ? { changes } : { changes, undo };
  const answer = (await plugins.ask(file, "change", asked)) as Answers["change"];
  if ("fontsMissing" in answer) {
    const fonts = answer.fontsMissing.map((font) => `"${font}"`).join(", ");
    throw new Unstepped(
      `Figma lacks the fonts ${fonts}, which the changes need, so it made none of them in the Figma file "${file}"; tell the designer to install each font and take the step again, or take the step without the changes of the texts and the text styles of those fonts`,
    );
  }
  if ("failed" in answer) {
    throw new Unstepped(
      `Figma failed to make the changes in the Figma file "${file}", and made none of them, saying: ${answer.failed}; mend the change that Figma names, and take the step again`,
    );
  }
  return answer.made;
}

// The images of the frames `frames`, with none asked where there's none.
async function looksIn(plugins: Plugins, file: string, frames: string[]) {
  if (frames.length === 0) return { layers: [] };
  return (await plugins.ask(file, "look", { layers: frames })) as Answers["look"];
}

// The capture of the layers `layers`, or the refusal where the file can't give it.
async function capturedIn(plugins: Plugins, file: string, layers: string[]): Promise<Captured> {
  const captured = capturedOf(await plugins.ask(file, "capture", { layers }));
  if ("failed" in captured) {
    throw new Unstepped(
      `Figma failed to capture the layers that the step touches in the Figma file "${file}", saying: ${captured.failed}; nothing changed`,
    );
  }
  if ("missing" in captured) {
    throw new Unstepped(
      `the Figma file "${file}" holds no layer of the ids ${captured.missing.join(", ")}; nothing changed, so read the frames again and take the step with the layers they hold`,
    );
  }
  return captured;
}

// What the session hears of a step whose frames the plugin didn't draw after it, `why`.
function standsUnchecked(file: string, why: string): Unstepped {
  return new Unstepped(
    `the step's changes stand in the Figma file "${file}", but no check judged their look, as ${why}; tell the designer that Figma's undo takes the step back, as one step, and ask them to keep the plugin open in that file`,
  );
}

// Why the frames that `judgement` names took the step back, and what Claude Code does next.
function reasonsOf(judgement: Judged): { why: string; next: string } {
  const { differ, unchecked } = judgement;
  const whys = [
    ...(differ.length === 0 ? [] : [`the frames ${differ.join(", ")} looked otherwise after it`]),
    ...(unchecked.length === 0
      ? []
      : [
          `the frames ${unchecked.join(", ")} couldn't be compared, as Figma gave no image of them before or after it that the look check reads`,
        ]),
  ];
  return {
    why: whys.join(", and "),
    next:
      differ.length === 0
        ? "no change is known to alter their look, so take the step again as it was"
        : "read the frames that looked otherwise again, and take the step again without the change that altered their look",
  };
}

// Takes the step back where `judgement` names a frame, as the part `undo` of a step of Figma's
// undo, where it names one, and throws what the session hears.
async function takenBack(
  plugins: Plugins,
  ask: StepAsk,
  taken: { changes: Change[]; captured: Captured; made: Record<string, string> },
  judgement: Judged,
  undo?: UndoPart,
): Promise<never> {
  const { why, next } = reasonsOf(judgement);
  try {
    await madeIn(plugins, ask.file, undoOf(taken.changes, taken.captured, taken.made), undo);
  } catch (error) {
    /* istanbul ignore if -- madeIn() refuses with Unstepped and Plugins's Unanswered alone; any other is a fault of the code */
    if (!(error instanceof Unstepped || error instanceof Unanswered)) throw error;
    throw standsUnchecked(ask.file, `${why}, and taking the step back failed: ${error.message}`);
  }
  throw new Unstepped(
    `the ${ask.step} step was taken back in the Figma file "${ask.file}", as ${why}; ${next}`,
  );
}

function doneText(ask: StepAsk, made: Record<string, string>, frames: string[]): string {
  const refs = Object.entries(made).map(([ref, id]) => `${ref}: ${id}`);
  return [
    `The ${ask.step} step is made and kept in the Figma file "${ask.file}", as one step of Figma's undo.`,
    frames.length === 0
      ? "It touched no layer, so no image was compared."
      : `The frames ${frames.join(", ")} look the same before and after it, by every pixel.`,
    refs.length === 0 ? "It made nothing." : `It made, by each ref: ${refs.join(", ")}.`,
  ].join("\n");
}

// The images of the frames `frames` before the step, or the refusal where Figma fails to draw them.
async function beforeIn(plugins: Plugins, file: string, frames: string[]): Promise<Looks> {
  const before = await looksIn(plugins, file, frames);
  if ("failed" in before) {
    throw new Unstepped(
      `Figma failed to draw the frames that the step touches in the Figma file "${file}", saying: ${before.failed}; nothing changed`,
    );
  }
  return before;
}

// The images of the frames `frames` after the step, or, where the plugin doesn't draw them, what
// the session hears of the step's changes standing unchecked.
async function afterIn(plugins: Plugins, file: string, frames: string[]): Promise<Looks> {
  let after: Answers["look"];
  try {
    after = await looksIn(plugins, file, frames);
  } catch (error) {
    /* istanbul ignore if -- Plugins's ask() refuses with Unanswered alone; any other is a fault of the code */
    if (!(error instanceof Unanswered)) throw error;
    throw standsUnchecked(file, `the plugin didn't draw its frames after it: ${error.message}`);
  }
  if ("failed" in after) {
    throw standsUnchecked(
      file,
      `Figma failed to draw its frames after it, saying: ${after.failed}`,
    );
  }
  return after;
}

// The changes made, as madeIn() gives them; or, where the plugin doesn't answer, what the session
// hears of changes that may stand unchecked.
async function changedIn(plugins: Plugins, file: string, changes: Change[], undo?: UndoPart) {
  try {
    return await madeIn(plugins, file, changes, undo);
  } catch (error) {
    if (!(error instanceof Unanswered)) throw error;
    throw standsUnchecked(file, `the plugin didn't answer whether it made them: ${error.message}`);
  }
}

// Ends the step of `ask`, which is kept, by the changes `finish`, as the last part of its step of
// Figma's undo; or throws what the session hears where the plugin doesn't make them.
async function finished(plugins: Plugins, ask: StepAsk, finish: Change[]): Promise<void> {
  let why: string;
  try {
    const asked = { changes: finish, undo: "close" as const };
    const answer = (await plugins.ask(ask.file, "change", asked)) as Answers["change"];
    if (!("failed" in answer)) return;
    why = `Figma said: ${answer.failed}`;
  } catch (error) {
    /* istanbul ignore if -- Plugins's ask() refuses with Unanswered alone; any other is a fault of the code */
    if (!(error instanceof Unanswered)) throw error;
    why = error.message;
  }
  const layers = finish.map((change) => (change as { id: string }).id).join(", ");
  throw new Unstepped(
    `the ${ask.step} step is kept in the Figma file "${ask.file}", as its frames look the same before and after it, but the layers ${layers}, in whose place it put uses of components, stay there hidden, as removing them failed: ${why}; don't take the step again, and tell the designer that they may delete those hidden layers`,
  );
}

/**
 * Takes the step that `ask` names in its file through the plugin open in it, as docs/architecture.md's
 * sequence S2 gives it, and gives what the session hears of the step kept: the frames compared and
 * the id of each collection, variable, style, component, component set, and use of a component
 * made, by its ref. Takes the step's kind in `order` once it asks the changes, as they may stand
 * from then on. A step of no change is kept with nothing asked of the plugin, a step that ties no
 * layer with no image asked, and a step that also names no variable, collection, or style of the
 * file with no capture asked. A step that puts uses of components in place of layers leaves its
 * step of Figma's undo open while it's judged, and closes it as it removes those layers, once kept,
 * or as it takes the step back.
 *
 * Throws organize's OutOfOrder where the step comes before a kind that the turn took; organize's
 * WrongChange where a change isn't of the step's form; organize's Unnamed where a change names a
 * variable, a collection, or a style that neither the step makes nor the file holds, or one that
 * several of the file take as their name; organize's Altering where a change would alter a value
 * that the look rests on; Unstepped, naming why and what to do, where Figma can't capture the
 * layers, draw their frames, or make the changes, where it lacks a font that the changes need,
 * naming each, where the step was taken back as the images of a frame differ or can't be compared,
 * where the step's changes may stand unchecked, or where the layers in whose place a kept step put
 * uses of components stay hidden; and Plugins's Unanswered where the plugin can't be asked before
 * the changes are asked. Each refusal before the changes are asked leaves the file as it was.
 */
export async function takeStep(plugins: Plugins, order: Order, ask: StepAsk): Promise<string> {
  order.check(ask.step);
  const given = changesOf(ask.step, ask.changes);
  const layers = layersToCapture(given);
  const captured =
    layers.length === 0 && !namesFileOwn(given)
      ? undefined
      : await capturedIn(plugins, ask.file, layers);
  const changes = captured === undefined ? given : withIds(given, captured);
  const frames = captured === undefined ? [] : framesOf(changes, captured);
  const before = await beforeIn(plugins, ask.file, frames);
  // From here on, the step's changes may stand, so the turn has taken its kind.
  order.take(ask.step);
  const finish = finishOf(changes);
  const undo = finish.length === 0 ? undefined : "open";
  const made = changes.length === 0 ? {} : await changedIn(plugins, ask.file, changes, undo);
  const judgement = judged(before, await afterIn(plugins, ask.file, frames));
  if (judgement.differ.length > 0 || judgement.unchecked.length > 0) {
    const close = undo === undefined ? undefined : "close";
    await takenBack(plugins, ask, { changes, captured: captured!, made }, judgement, close);
  }
  if (finish.length > 0) await finished(plugins, ask, finish);
  return doneText(ask, made, frames);
}
