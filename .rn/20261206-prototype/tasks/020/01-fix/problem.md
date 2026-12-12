The organizer lets three wrong components steps through to Figma, which then changes the file before anything stops it.

1. A use names a component that a later change of the step makes. Figma makes the changes and then takes them back, saying only 'no component is made or held under "btn"'.
2. Two uses take the place of one layer.
3. A use takes the place of a layer inside another layer that the step replaces. The server keeps the step, but removing the replaced layers at its end fails. The report then says that the layers "stay there hidden" and asks the designer to delete them, though none remain. Figma's undo also stays open, so the designer's next edit falls into the same undo step.

Mend: the organizer refuses each of these before Figma changes anything. Each refusal names the change and says what to mend. See .rn/20261206-prototype/tasks/019/02-content/evaluator.json, N9.
