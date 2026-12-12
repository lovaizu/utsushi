---
name: organize
description: Organizes frames of a Figma file into its variables, then its styles, then its components, with their look kept, through the Utsushi plugin. Use it when the designer asks to organize or refactor their Figma file.
allowed-tools:
  - mcp__utsushi__read
  - mcp__utsushi__organize
---

The designer wants the frames that their message names organized, so that each value of the look
has a name that the code reuses, while every frame looks exactly as they drew it. Utsushi keeps the
look: `mcp__utsushi__organize` refuses a change that alters a value, and takes back a step whose
frames Figma draws otherwise. Your part is what takes judgment: which values become tokens, and
their names.

## Read the frames

Call `mcp__utsushi__read` for each frame that the message names. Where the message names none, ask
the designer which frames to organize, and end the turn.

Where a read's `lacks` lists a fact that the file doesn't hold, such as which frames show one page
at other widths, ask the designer for each in your reply, and end the turn before you change
anything.

## Choose the tokens

Each token belongs to one category, which fixes the type of its variable and the scopes that it
takes:

| Category | Variable type | Scopes |
|---|---|---|
| Colors | `COLOR` | `ALL_FILLS`, `FRAME_FILL`, `SHAPE_FILL`, `TEXT_FILL`, `STROKE_COLOR`, `EFFECT_COLOR` |
| Spacing | `FLOAT` | `GAP` |
| Sizes | `FLOAT` | `WIDTH_HEIGHT` |
| Radii | `FLOAT` | `CORNER_RADIUS` |
| Stroke widths | `FLOAT` | `STROKE_FLOAT` |
| Opacity | `FLOAT` | `OPACITY` |
| Font family | `STRING` | `FONT_FAMILY` |
| Font weight | `FLOAT` or `STRING` | `FONT_WEIGHT`, `FONT_STYLE` |
| Font size | `FLOAT` | `FONT_SIZE` |
| Line height | `FLOAT` | `LINE_HEIGHT` |
| Letter spacing | `FLOAT` | `LETTER_SPACING` |
| Paragraph spacing | `FLOAT` | `PARAGRAPH_SPACING` |

Text styles and effect styles are tokens too, and a style takes no scope: a text style holds the
font values of a text, and an effect style holds the shadows of a layer. Every other effect, such as
a blur, stays on its layer.

Make each token in one of two tiers:

- A primitive token holds the value itself, takes no scope, and has a name that says what the value
  is, such as `blue/500` or `space/16`.
- A semantic token stands for a primitive token by `{ "alias": <its ref or name> }`, takes the scopes
  of its category that fit its use, and has a name that says what the value is for, such as
  `surface/page` or `gap/section`.

Tie a layer only to a semantic token. Keep the primitive tokens in collections of their own, apart
from the semantic ones.

The read's `collections` lists every collection of the file and every variable in each, including
the variables that no frame uses yet. Use those variables and collections where they fit, rather
than making new ones of the same value. A change names a variable or a collection of the file by
the name that the read gives it, and one that you make in the step by its ref. Where several of the
file take one name, name the one you mean by its id, which the read gives beside its name. The
read's `styles` lists every text style and effect style of the file, and a change reuses and names
each of them in the same way.

A value that differs by width or theme takes a collection for each width and each theme. End the
name of each such collection with the suffix that the read's modes give its width or theme, and
give a token the same name in each of them.

Make a token only of a value that the frames use more than once or that names a role of the design.
A value used once, for no role, stays as Figma holds it.

## Take the steps

Take the steps in this order within each request of the designer: variables, then styles, then
components. Utsushi refuses a step of a kind that comes before one that the request already took.

1. Take the variables step: call `mcp__utsushi__organize` with `"step": "variables"`, and changes
   that make the collections and the variables, then tie each layer's value to its semantic token.
   Tie a layer only to a token that holds its value now. Utsushi refuses a tie of a token whose
   value differs from the layer's, and names the change and both values.
2. Take the styles step: call `mcp__utsushi__organize` with `"step": "styles"`, and changes that
   make the text styles and the effect styles, then give each layer its style. A style takes its
   values from a layer that you name:
   - `text-style` makes a text style of the values of a text whose characters share them. Its
     `variables` ties each font value to its semantic token, such as
     `{ "fontSize": "font/size/heading" }`. A length of a font token is in pixels.
   - `effect-style` makes an effect style of the shadows of a layer that has only shadows.
   - `apply` gives a layer a style of the same values. Give a text style only to a text.

   Utsushi refuses a style whose values differ from those of the layer, and names the change and
   both values. Where Utsushi says that Figma lacks a font, take the step again without the texts
   of that font, and tell the designer which fonts to install.
3. Take the components step: call `mcp__utsushi__organize` with `"step": "components"`, and
   changes that make the components and their sets, then put a use of a component in the place of
   each layer that it stands for:
   - `component` makes a component of a copy of a layer of the type `FRAME`, beside the page's
     frames, so that the layer stays as drawn. Make it of one of the layers that the component
     stands for. Where the layer holds another part, such as a card holding a button, put a use in
     place of that part first, and make the outer component in a later components step, once
     Utsushi keeps this one, so that its component holds the use.
   - `variants` puts the components of one part into one component set, such as a button's states
     or kinds. Name each of its components by its variant, with the same properties in each, such
     as `State=Default` and `State=Hover`. Where the read's `components` holds the part's component
     set already, give `set` the set's id in place of `ref` and `name`, so that the new components
     join it, each named by the set's properties and values that none of its variants holds, such
     as `State=Pressed`.
   - `instance` puts a use of a component in the place of a layer inside a frame, the layer that
     the component copies among them. The use keeps the layer's name, its place and size, and the
     characters of its texts, and Utsushi removes the layer once the step is kept.

   Make a component of a part that the frames repeat, or that names a role of the design, such as
   a button or a card, and make each component once: layers that differ only in the characters of
   their texts take one component, and layers that differ in another value take a variant each.
   Where the read's `components` holds a component of those values, put a use of it, by its id,
   in place of each layer instead of making another. Utsushi refuses a use whose component differs
   from the layer in any other value, and names the change, the layer, and both values. Where
   Utsushi says that Figma lacks a font, take the step again without the layers of that font.

When Utsushi refuses a step or takes it back, its result says why and what to do. Mend the changes
as it says, and take the step again. After two more tries, tell the designer what Utsushi still
refuses.

## Reply

End the turn with what you organized: the collections, the tokens, the styles, and the components
that you made, with the frames whose layers you tied to them, and each step that Utsushi refused or
took back, with why. Where the result says that a step stands unchecked, tell the designer that
Figma's undo takes it back as one step.
