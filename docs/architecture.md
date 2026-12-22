# Utsushi architecture

## User stories

- S1: the designer wants to talk with Claude Code from inside Figma about the part of the design
  they point at, and get answers from what the file holds.
- S2: the designer wants their file organized into variables, styles, and components with its look
  unchanged, so that building with Auto Layout is all they do for Claude Code.
- S3: the designer wants their design built in the code their project uses, just as they drew it
  at each width and in each theme.
- S4: the designer wants to bring Claude Code into the Figma they already use, on Figma's free
  plan.
- S5: the maintainer wants to add another kind of code to build designs in, such as WordPress or
  a frontend framework, while how Utsushi reads Figma and each kind already there stay as they
  are.
- S6: the designer wants to see which parts of their file keep it from being built well, and where
  a change to what the file defines goes, and to act on or ask about any part where they see it.

## Solution strategy

### Principles

Utsushi links the designer's Figma to their own Claude Code session, and hands Claude Code each
value of the design as Figma holds it, by the name that the file gives it, so that Claude Code
builds and organizes the design from Figma's facts, and checks what it built against them, never
against a look it guesses.

- P1: the file's facts, never a guess
  - P1.1: Claude Code gets each value that Figma holds for the layers it reads.
  - P1.2: a look that no value carries reaches Claude Code as an image that Figma draws.
  - P1.3: each value that the file names by a variable or a style keeps that name wherever it
    goes.
  - P1.4: what Utsushi can't read reaches Claude Code marked as unread, with the layer it belongs
    to.
  - P1.5: a component reaches Claude Code once, with every variant.
  - P1.6: each use of a component says which component and which variant it uses, and what it
    changes.
  - P1.7: a design read of a frame carries all that building it at every width and in every theme
    takes.
  - P1.8: a design read lists each fact that the code needs and the file doesn't hold, such as
    where a width starts, and Claude Code asks the designer for each.
  - P1.9: the file keeps each such answer, so that the designer gives it once.
- P2: built as drawn
  - P2.1: the same design read gives the same mapped code on every run.
  - P2.2: Claude Code decides only what the values leave open, such as what a layer is for and
    where its code goes in the project.
  - P2.3: each check of the built code compares the values that it shows with the design read,
    never with an image.
  - P2.4: the designer sees, with each build, whether it was checked and each difference.
- P3: the designer's own tools, on the free plan
  - P3.1: all of Utsushi works on Figma's free plan, with nothing that a paid plan brings.
  - P3.2: the designer talks from inside Figma with the Claude Code session they started, and
    reads each reply there.
  - P3.3: the designer's messages reach the session one at a time, each in a turn of its own.
  - P3.4: the suffix of the name of a frame, of a variable, or of a variable's collection gives its
    mode, a width or a theme, as the free plan gives each collection one Figma mode.
  - P3.5: where a collection has more than one Figma mode, the name of each Figma mode gives its
    width or its theme.
  - P3.6: the designer gets the Figma plugin with Utsushi itself, with nothing to build.
  - P3.7: the designer imports the Figma plugin once, and each update of Utsushi reaches it with
    no import again, except an update of the part of the plugin that reaches into the file, for
    which the plugin asks them to import it again from the same place.
  - P3.8: the designer talks from a Claude Code session inside a Docker Sandbox (sbx) as from one
    outside it, given the steps on the host that only they can take.
- P4: the design stays with the designer
  - P4.1: the file's values go from Figma to the designer's own Claude Code session through their
    own computer alone.
  - P4.2: only the plugin that the designer linked once can put words into the session or answer
    what the session asks of the file.
  - P4.3: Claude Code reads and changes only the file that it names.
- P5: the look kept
  - P5.1: a change to the file keeps every value that the look rests on.
  - P5.2: images that Figma draws of each frame before and after a step show whether the look
    stayed.
  - P5.3: a step whose images differ comes undone before the next step.
  - P5.4: Claude Code organizes the file into variables first, then styles, then components.
  - P5.5: the designer takes back each step with Figma's own undo.
  - P5.6: the designer builds layout with Auto Layout, and nothing else for Claude Code.
- P6: one design read for every target
  - P6.1: the design read of a design is the same whatever target it's built in.
  - P6.2: each target brings its own mapping of the design read into code, its own measure of the
    values that the built code shows, and its own guide for Claude Code.
  - P6.3: adding a target changes nothing that reads Figma or serves another target.
- P7: rules kept by code
  - P7.1: each rule that must hold on every run lies in code that a test runs without Figma or
    Claude Code.
  - P7.2: a guide for Claude Code holds only what needs Claude Code's judgment, such as names.
  - P7.3: what the designer installs holds only what runs.
- P8: working across updates and stops
  - P8.1: the plugin and the server tell each other which version of their protocol they speak,
    and refuse another.
  - P8.2: an ask that goes unanswered or can't be met ends with what the designer or Claude Code
    does next.
- P9: the file's state in the designer's sight
  - P9.1: the designer sees, before a build, how ready each layer is to be built, and why.
  - P9.2: the designer sees which layers a change to a value or a component that the file defines
    for reuse reaches, before they make it.
  - P9.3: the designer selects any layer where they see it, however deep it lies, and their message
    is about that layer.

### Concept model

![Utsushi's concepts](images/concept-model.svg)

- Key\
  Proves that a request comes from the one copy of Utsushi in Figma that was linked once.
- Message\
  Carries a request of the conversation, which Claude Code takes in a turn of its own, or the reply
  that ends that turn, so that the conversation runs inside Figma and answers about the layers
  pointed at.
- File\
  Tells which Figma file a message, a read, or a change is about, so that each goes to that file
  alone.
- Mode\
  Stands for a width or a theme of the design, so that every design read and every target builds
  the same widths and themes.
- Capture\
  Holds Figma's values of the layers read and of all that they use, in Figma's own shape, so that
  a change of Figma's Plugin API stays apart from the form of a read.
- Design read\
  Holds what building the layers read takes, in a form that no target depends on, so that every
  target builds from the same facts.
- Layer\
  Places each value where the design shows it, such as in a frame, a text, or a use of a
  component.
- Condition\
  Tells how ready a layer is for building, so that the designer mends first what matters most. A
  layer blocks building where Claude Code can't build it faithfully as it stands, can improve where
  the code gets a value that the file doesn't name for reuse, and is fine otherwise.
- Component\
  Lets a part that the file defines once be built once, with every variant, among them states that
  no page shows.
- Token\
  Names a value for reuse, so that the code changes the value in one place.
- Raw value\
  Keeps a value that no token names as Figma gives it, so that nothing of the look is lost.
- Unread value\
  Marks where a value couldn't be read, so that nothing stands in its place unseen.
- Image\
  Keeps a look that no value carries, or a frame as Figma draws it before and after a step, so that
  it's built or compared as Figma drew it.
- Target\
  Stands for a kind of code that designs are built in, so that each kind brings its own way into
  code and back. HTML and CSS is the first target.
- Mapped code\
  Holds the target's code for a design read, made by rules that give one result for each value, as
  the start of the project's code.
- Element map\
  Marks each element of the project's code with the layer that it builds, so that the built values
  are read back layer by layer.
- Measurement\
  Holds what the built page shows of each layer, in the design read's terms, so that one
  comparison serves every target.
- Difference\
  Shows where the built page departs from the design, so that the code is mended there. Apart
  from those, it shows each value that the code approximates, so that the designer knows where the
  code only comes near the design.
- Change\
  Holds one organizing change to the file, such as a layer's color tied to a variable of the same
  value.
- Step\
  Groups the changes of one kind, variables, styles, or components, so that they're checked and
  taken back together.

Strategies:

- A token is a value that the file names in one of the categories of the following table, each
  with its Figma variable scopes and its type in the
  [Design Tokens Format Module](https://www.designtokens.org/) of the W3C Design Tokens Community
  Group. [P1.3]\
  Intent: every target writes each named value by one kind, and Claude Code gives each token it
  defines the scopes of its category, so that Figma offers it only where it fits.\
  Over: paint styles as tokens, as a paint style can stack several paints, where a color variable
  gives one color one name.

  | Category | Defined by | Figma variable scopes | Token type |
  |---|---|---|---|
  | Colors | Color variable | `ALL_FILLS`, `FRAME_FILL`, `SHAPE_FILL`, `TEXT_FILL`, `STROKE_COLOR`, `EFFECT_COLOR` | `color` |
  | Spacing | Number variable | `GAP` | `dimension` |
  | Sizes | Number variable | `WIDTH_HEIGHT` | `dimension` |
  | Radii | Number variable | `CORNER_RADIUS` | `dimension` |
  | Stroke widths | Number variable | `STROKE_FLOAT` | `dimension` |
  | Opacity | Number variable | `OPACITY` | `number` |
  | Font family | String variable | `FONT_FAMILY` | `fontFamily` |
  | Font weight | Number or string variable | `FONT_WEIGHT`, `FONT_STYLE` | `fontWeight` |
  | Font size | Number variable | `FONT_SIZE` | `dimension` |
  | Line height | Number variable | `LINE_HEIGHT` | `dimension` |
  | Letter spacing | Number variable | `LETTER_SPACING` | `dimension` |
  | Paragraph spacing | Number variable | `PARAGRAPH_SPACING` | `dimension` |
  | Text styles | Text style | None, as a style has no scope | `typography` |
  | Effect styles | Effect style of shadows | None, as a style has no scope | `shadow` |

- Each token lies in one of two tiers, and a layer uses semantic tokens alone: the name of a
  primitive token says what the value is, such as a step of a color scale, and the name of a
  semantic token says what the value is for, and each semantic token stands for a primitive token.
  [P1.3]\
  Intent: a change of a value changes one token, and the code reads by what each value is for.\
  Over: one tier, as a value that serves several purposes would then change for all of them at
  once.
- A primitive token takes no scope. [P1.3]\
  Intent: where a value is picked in Figma later, Figma offers only the semantic tokens.
- The design reader takes a variable's category from the fields of the layers that it's bound to,
  with its scopes only as a hint, and a primitive token takes the category of the semantic tokens
  that stand for it. [P1.3]\
  Intent: a file not yet organized, whose variables have every scope, reads the same as one that
  Claude Code organized.\
  Over: the category taken from the scopes alone, as Figma gives a new variable every scope, and a
  primitive token has none.
- Utsushi fixes each category, its scopes, its type, and the two tiers, and leaves the names of
  the tokens to Claude Code's judgment of each file. [P7.2]\
  Intent: the names, which take judgment of each file, change with no change to the code.
- Each other variable or style that a layer uses goes as the raw value it gives, with its name,
  such as a paint style, a grid style, an effect style with a blur, or a variable of text, of true
  or false, or of a font variation. [P1.3]\
  Intent: the code keeps the name that the file gave each value, and every value reaches Claude
  Code whole.
- A token that stands for another goes as a reference to that token. [P1.3]\
  Intent: the code keeps the file's tiers of names.
- A token takes its value for each mode from the suffix of the name of its collection or of its
  own name, and a frame takes its width from the suffix of its name. [P3.4]\
  Intent: one token and one page carry every width and theme on the free plan, so that a change to
  one width or theme reaches the code in one place.\
  Over: sections around the frames of one page, as sections would then no longer arrange the
  canvas, and no section can hold a variable. Over pairs kept apart from the names, as the file
  then doesn't show them.
- Where a collection has more than one Figma mode, a token takes its value for each width or
  theme from the Figma mode of that name. [P3.5]\
  Intent: a file made on a paid plan reads the same as one made on the free plan.
- The file keeps each width and theme, with its name suffix and, for a width, where it starts, as
  plugin data in the file. [P1.9]\
  Intent: every read and every target finds the same widths and themes, and the designer gives
  each once.
- A design read of a frame carries each frame of the same page at other widths, each token's
  value in every mode, and the widths and themes that the file keeps. [P1.7]\
  Intent: Claude Code builds every width and theme from one selected frame.
- A component goes in the design read once, with every variant. [P1.5]\
  Intent: Claude Code builds each part once, with the states that no page shows, such as a hover.
- Each layer that uses a component names the component, the variant, and the values it changes.
  [P1.6]\
  Intent: the code uses the part where the design does, and changes only what the design changes.
- A layer whose look no value carries, such as a vector drawing, goes as an image that Figma draws,
  and a picture that the file holds goes as its own file. [P1.2]\
  Intent: what Claude Code can't build from values still looks as the designer drew it.
- A design read holds each unread value with its layer and the kind of value it is. [P1.4]\
  Intent: Claude Code tells the designer what it lacks, instead of filling it in.
- The design reader lists in the read each fact that the code needs and the file doesn't hold,
  such as where a width starts, or which frames show one page at other widths, and a unit test of
  the design reader checks that list. [P1.8]\
  Intent: whether Claude Code asks the designer rests on code that a test runs.\
  Over: the guides leading Claude Code to notice what the file lacks, as a guide can't make it do
  so on every run.
- A design read keeps Figma's own name and unit for each value. [P6.1]\
  Intent: each value traces back to Figma, and each target converts it by its own rules.
- The design reader resolves a text's Auto line height into the number of pixels that Figma laid
  the text out with. [P1.1]\
  Intent: every target writes each line as tall as Figma laid it out, as a browser's normal line
  height differs from the one that Figma gives Auto.
- The form of a design read changes only by adding. [P8.1]\
  Intent: each target keeps working as the form grows.
- The element map lies in the code itself. The mapped code marks each element with the layer that
  it builds, in an attribute of the element, such as a data attribute in HTML. The marks stay in
  the project's code, and a target may strip them at the project's build. [P2.3, P7.1]\
  Intent: the check finds each layer's element by a rule that code keeps, however people edit the
  project's code later, and a mark does no harm in the project.\
  Over: an element map kept apart from the project's code, in which Claude Code notes which element
  builds each layer. A rule that must hold on every run would then rest on Claude Code, and the map
  would go stale when people edit the code.
- A measurement gives each layer's box, colors, and text values in the design read's own terms,
  whatever the target. [P6.2]\
  Intent: one comparison serves every target.

### Components

![Utsushi's components](images/components.svg)

- /utsushi:up (prompt)\
  Starts Utsushi for the session, and tells the designer how to link the plugin.
- Mod (Claude Code mod)\
  Carries the designer's words into the session and its replies out, one turn at a time, and gives
  Claude Code the tools that reach the file.
- Plugin setup (shell script)\
  Answers for where the Figma desktop app on the host imports the plugin from, when the session
  runs inside sbx: proposes a folder that sbx shares with the host, refuses any other, and puts
  the plugin's build there.
- Server (script on Bun)\
  Is the one meeting point of the session and the plugin: it serves the plugin UI, lets in only
  the linked plugin of its own version, sends each ask to the plugin open in the file that the ask
  names, and keeps the work folder.
- Design reader (script)\
  Answers for what of Figma's values Claude Code gets, and in what form: which values are tokens,
  which go raw, and which layers go as images.
- Organizer (script)\
  Answers for the file's look through the organizing: the order of the steps, which changes keep
  the look, and taking back a step whose look changed.
- Look check (script)\
  Tells whether a frame looks the same in two images that Figma drew.
- File check (script)\
  Answers for what the designer learns of the file before a build: each layer's condition with its
  reasons, and which layers a change of each token and component reaches.
- Target mapping (script, one a target)\
  Turns a design read into its target's code by rules that give one result for each value, and
  names each layer whose look the target can't write and each value that the code approximates.
- Target measure (script, one a target)\
  Reads back from the page that the project serves the values that each layer shows, in the design
  read's terms.
- Fidelity check (script)\
  Answers for how faithful the built code must be: finds each value that it shows otherwise than
  the design.
- Target guide (prompt, one a target)\
  Leads Claude Code to fit the mapped code into the project, deciding only what the values leave
  open.
- Organizing guide (prompt)\
  Leads Claude Code to name the file's tokens and choose its changes within the token categories
  and tiers that Concept model fixes.
- Plugin UI (page that the server serves, in Figma's plugin window)\
  Gives the designer the conversation inside Figma, with the file's layers and what the file
  defines beside it, and carries the server's asks to the plugin main.
- Plugin main (Figma plugin code)\
  Is the only part that reaches into the Figma file: it captures values, has Figma draw images,
  selects layers, makes the changes it's given, and keeps the key.

Strategies:

- A mod inside the session starts a server beside it, and a page outside the session connects to
  that server, which carries words and asks between the two. Utsushi takes this pattern from spot
  in lovaizu/ccpm, and reuses spot's parts where they fit. [S1, P3.1]\
  Intent: the session and the plugin meet, though a mod can't listen for a connection, and the
  plugin, inside Figma, can't start the server or the mod.\
  Over: the Model Context Protocol (MCP) server of Figma, as its read tools allow a file on the
  free plan 20 calls a month, and its tool that changes a file needs a paid plan. Over Framelink
  too, as it reads through the same REST API of Figma, under the same limit. Over
  grab/cursor-talk-to-figma-mcp as well, as it holds no rules for a faithful reproduction.
- Each decision about Figma's values, a layer's condition, the file's look, and the built code lies
  in a script that a test runs without Figma or Claude Code, and the mod, the server, and the
  plugin only carry what the scripts decide. [P7.1]\
  Intent: a test runs each decision on fixed input, and a change of Claude Code's mod engine or of
  Figma's Plugin API changes only the part that meets it.
- The plugin main hands over Figma's values in Figma's own shape, and the design reader alone
  turns them into a design read. [P6.1]\
  Intent: a change of the Plugin API, on Figma's schedule, and a change of the form, on the
  targets' needs, each change one part.\
  Over: the plugin making the design read, as it would then change for both reasons.
- Each target's code comes from its mapping by rules that give one result for each value, such as
  Auto Layout as a flexible box and a token as a custom property in CSS. [P2.1]\
  Intent: the same design gives the same values in code on every run, and a test checks each
  rule.\
  Over: Claude Code writing the code from the design read alone, as the same value could then give
  other code on another run, and no test would see a rule broken.
- The HTML and CSS target maps grid Auto Layout to a CSS grid, with each Auto track of Figma as
  1fr, and a layer placed absolutely inside Auto Layout to a box placed absolutely inside its
  parent, by its constraints. [P2.1, P5.6]\
  Intent: each layout that the designer builds with Auto Layout gives one form of code, with each
  layer where they placed it.
- The mapping writes every line height of a text as an explicit value. Where the browser supports
  a trim of a text box, such as text-box-trim in CSS, the mapping writes Figma's vertical trim as
  that trim. [P2.1]\
  Intent: each text lays out as tall as Figma laid it out, which a browser left to its defaults
  doesn't do.
- A value that a target can't write exactly, such as corner smoothing or a blend mode, goes in
  one of two ways. Where the look depends little on it, the code approximates it in the nearest
  form that the target writes, marked as approximated in the mapped code's result. Where the look
  depends on it, as with a vector or a diamond gradient, it goes as an image that Figma draws of
  its layer, at the mapping's ask. Each target's mapping makes this choice for each kind of value.
  [P1.2, P2.4]\
  Intent: the form keeps every value whatever a target can write, each target asks for an image
  only where an approximated value would change the look, and the designer knows where the code
  only comes near the design.
- A target is a mapping, a measure, and a guide of the same name, and the server finds each by
  that name. [P6.3]\
  Intent: a new target adds its own three parts, and changes no other part.
- The organizer lets a change through only where every value that the look rests on stays, such
  as a variable tied in place of a color of the same value, and refuses the step otherwise, naming
  the change and the value. [P5.1]\
  Intent: a step can't alter the look, and a refusal names what would have changed.\
  Over: changes checked by images alone, as an image shows that a frame differs but not which
  change made it differ.
- The organizer refuses a step of a kind that comes before a kind already taken in the same turn.
  [P5.4]\
  Intent: each step stands on the one before, and the first step goes on where a font is missing,
  as variables need no font loaded.
- Where a step's frames differ, the organizer gives the changes that set each value back to its
  value in the capture before the step, and the server has the plugin make those changes before
  it answers the session. [P5.3]\
  Intent: the file never keeps a look that the designer didn't draw, whatever Claude Code does
  next.\
  Over: Claude Code taking the step back, as a guide can't make it do so on every run. Over
  Figma's undo, as the designer may change the file between the step and the check, and an undo
  would take back their change in place of the step.
- The plugin main makes the changes of a step whole or not at all, refusing the step where a font
  that a change needs isn't in Figma, and naming the font. [P5.1]\
  Intent: no step stands half made.
- The plugin main closes each step as one step of Figma's undo. [P5.5]\
  Intent: the designer takes back any step with the undo they know.
- The look check counts two images of a frame the same only where every pixel is the same. [P5.2]\
  Intent: the sameness of the look rests on Figma's own drawing, which gives the same frame the same
  pixels on every run.\
  Over: a tolerance, as it would let a small change of the look pass.
- The server has the file check judge each layer by rules on the design read. A layer that places
  its layers without Auto Layout or holds an unread value blocks building, and one with a value
  that no token or style names can improve. [P9.1, P7.1]\
  Intent: the designer sees the file as Claude Code gets it, and a test checks each rule without
  Figma.
- The plugin UI shows the file's layers and what the file defines beside the conversation, and each
  message carries the layers selected. [P9.1, P9.2, P9.3]\
  Intent: the designer goes from a layer that they see to a request about it in one place, with no
  need to describe the layer in words.
- The fidelity check holds one tolerance for each kind of value, such as half a pixel for a box,
  the same for every target, and names each value outside it with both its values. [P2.3, P6.1]\
  Intent: the check finds every value that the built code changed, and only those, and every target
  is held to the same faithfulness.\
  Over: a tolerance that each target sets by the rounding of its own units, as a target could then
  loosen its own check. Over comparing a screenshot of the built page with an image from Figma, as
  it can't show which value is off.
- The fidelity check compares a text's box and each of its line boxes within the same tolerance as
  any other box. [P2.3]\
  Intent: the check finds each text that the page lays out otherwise than Figma did. The line
  heights and the trim that the mapping writes give a faithful text the same boxes as in Figma.
- The fidelity check names each layer of the read whose mark it can't find in the built page as a
  difference, and reports each approximated value apart from the differences. [P2.3, P2.4]\
  Intent: a layer that the project's code lost or never built shows as a fault to mend, and an
  approximated value never shows as one.
- Where a turn built code, the server adds to the turn's reply the last check's differences, or a
  note that no check ran since the code was built. [P2.4]\
  Intent: the designer knows how far to trust each build, whatever the reply says.
- The mod makes the key once, keeps it in Utsushi's data folder, and gives it to the server at each
  start, and the plugin main keeps it in the plugin's storage in Figma. [P4.2]\
  Intent: the designer links the plugin once, and each new session connects with no step of
  theirs.
- The server lets in only a request that carries the key and names the server's own host and
  port. A request for the plugin UI's page needs no key, as the plugin loads the page before it
  holds the key, and the page holds no value of the file or of the session. The mod's check of the
  port published from sbx needs neither, as it comes through the host under the host's name, and
  the server answers it with only a digest of the key, from which no one reads the key. [P4.2,
  P3.8]\
  Intent: no page open in a browser on the same computer, nor any other program, puts words into
  the session or reads the file.\
  Over: no key, as any page in a browser can send a request to a port on the computer.
- The plugin says at each connection which file it's open in. The server sends each ask to the
  plugin open in the file that the ask names, and refuses the ask where no plugin or more than one
  is open there. [P4.3]\
  Intent: with the plugin open in several files, each read and each change reaches the file that
  Claude Code meant.
- The plugin and the server share one protocol, which gives the form of each message and each ask
  that they send each other. At each connection, each says which version of the protocol it
  speaks, and the server refuses another version, naming both. [P8.1]\
  Intent: a plugin whose main speaks a version other than the server's tells the designer to
  import it again, instead of failing in the middle of a read.\
  Over: a server that speaks every earlier version, as each version would then stay in the server
  and its tests.
- The server refuses an ask that the plugin doesn't answer in time, and each refusal names what
  failed and what the designer or Claude Code does next. [P8.2]\
  Intent: no tool call waits forever, and the designer learns from the reply what to do.
- The plugin UI carries each ask of the server to the plugin main, and the answer back. [S1]\
  Intent: the plugin reaches both the server and the file, as in Figma only the plugin UI can open
  a network connection, and only the plugin main reaches the file.
- The plugin main stays a small, generic executor of captures, images, and changes. [P3.7]\
  Intent: the plugin main rarely changes, so that most updates of Utsushi reach the designer with
  no import again.
- The mod reaches the server over a Unix socket that only the designer's user can open, as spot's
  mod does. [P4.1]\
  Intent: the side that puts prompts into the session stays off the network.
- The mod stops the server when the session that started it ends. [P3.2]\
  Intent: the plugin talks only with a session that the designer has open, and no server outlives
  the session that would take its messages.
- The server refuses a start from a second session while the first session's server holds the
  port, and names that another session's server holds it. [P3.2, P8.2]\
  Intent: the designer's words reach the one session that they started Utsushi in, and the
  designer learns which session to end or to use.\
  Over: one server shared by several sessions, as a message would then reach a session that the
  designer didn't mean.
- The server runs on Bun. [S1]\
  Intent: spot's server, its checks, and its tests serve again, and the server runs from its
  source, with no build.

### Sequences

#### S1: a conversation about the selected layers

```mermaid
sequenceDiagram
  actor D as designer
  participant PU as Plugin UI
  participant PM as Plugin main
  participant SV as Server
  participant DR as Design reader
  participant MD as Mod
  participant CC as Claude Code session
  D->>PU: types a message, with layers selected in Figma (Message) [S1]
  PU->>PM: asks the file and the layers selected (File, Layer) [S1]
  PM-->>PU: the file and the layers selected (File, Layer) [S1]
  PU->>SV: sends the message under the key (Message, Key, File, Layer) [P4.2]
  alt the key isn't the one that the mod made [P4.2]
    SV-->>PU: refuses it [P4.2]
    PU->>D: asks for the key, which goes as in S4 (Key) [P4.2]
  else the key is the mod's [P4.2]
    SV-->>PU: takes it [S1]
    MD->>SV: pulls the next message (Message) [P3.3]
    opt Claude Code is busy with a turn [P3.3]
      Note over MD: holds the message until the turn ends [P3.3]
    end
    MD->>CC: submits the message as a prompt, naming its file and layers (Message, File, Layer) [P3.2]
    opt Claude Code reads the layers [P1.1]
      CC->>MD: calls the read tool for the file and the layers (File, Layer) [P4.3]
      MD->>SV: asks a read of them (File, Layer) [P1.1]
      alt no plugin, or more than one, is open in that file [P4.3]
        SV-->>MD: refuses, asking the designer to open the plugin in that file alone (File) [P4.3]
      else one plugin is open in that file [P4.3]
        SV->>PU: asks a capture of the layers (Layer) [P1.1]
        PU->>PM: asks the capture (Layer) [P1.1]
        alt the plugin doesn't answer in time [P8.2]
          SV-->>MD: refuses, asking the designer to keep the plugin open in that file (File) [P8.2]
        else no such layer is in the file any longer [P1.4]
          PM-->>PU: refuses, naming the layers it can't find (Layer) [P1.4]
          PU->>SV: answers with the refusal (Layer) [P1.4]
          SV-->>MD: the refusal (Layer) [P1.4]
        else the layers are there [P1.1]
          PM-->>PU: Figma's values of the layers, of all they use, of every token in every mode, and of the file's widths and themes (Capture) [P1.7]
          PU->>SV: answers with the capture (Capture) [P1.1]
          SV->>DR: has it read the capture (Capture) [P1.3]
          DR-->>SV: the read, the frames of the same page at other widths that it lacks, and the layers whose look no value carries (Design read, Layer) [P1.7]
          opt the read lacks frames of the same page at other widths [P1.7]
            SV->>PU: asks a capture of those frames, which goes as above (Layer) [P1.7]
            PU->>SV: answers with the capture (Capture) [P1.7]
            SV->>DR: has it read the captures together (Capture) [P1.7]
            DR-->>SV: the whole read (Design read) [P1.7]
          end
          opt the read names layers whose look no value carries [P1.2]
            SV->>PU: asks an image of each (Layer) [P1.2]
            PU->>PM: asks the images (Layer) [P1.2]
            PM-->>PU: an image of each, drawn by Figma (Image) [P1.2]
            PU->>SV: answers with the images (Image) [P1.2]
          end
          Note over SV: keeps the read and its images in the work folder [P2.3]
          SV-->>MD: the read, with where each image lies (Design read, Image) [P1.1]
        end
      end
      MD-->>CC: the read whole, or where its file lies if one tool result can't take it, or the refusal (Design read) [P1.1]
    end
    CC->>MD: ends the turn with its reply (Message) [P3.2]
    MD->>SV: posts the reply (Message) [P3.2]
    SV->>PU: sends the reply (Message) [P3.2]
    PU->>D: shows the reply under the message (Message) [P3.2]
  end
```

Strategies:

- Each message names the file and the layers selected when the designer sent it. The
  read tool reads those layers, or, where no message names any, the layers selected at the call.
  [S1]\
  Intent: Claude Code answers about the part that the designer pointed at, even where they select
  another while it works.
- For Claude Code, the plugin captures the layers when Claude Code asks for them. [P1.1]\
  Intent: Claude Code reads the file as it stands, and nothing goes that no one asked for.\
  Over: the plugin sending each selection as it changes, as a large frame would then go at each
  click.
- The next message goes to the session only once the turn of the one before ends, and the reply
  is the text that ends the turn. [P3.3]\
  Intent: each message gets a reply of its own.\
  Over: submitting each message as it comes, as spot found that Claude Code merges prompts queued
  together into one turn.
- The mod gives a read whole where it fits in one tool result, and otherwise where the server
  wrote it in the work folder. [P1.1]\
  Intent: Claude Code gets every value, however large the read.
- The server keeps each read and its images in the work folder. [P2.3]\
  Intent: the check of the built code compares it with the read that the code was built from.

#### S2: the file organized with its look kept

```mermaid
sequenceDiagram
  actor D as designer
  participant PU as Plugin UI
  participant PM as Plugin main
  participant SV as Server
  participant OR as Organizer
  participant LC as Look check
  participant MD as Mod
  participant CC as Claude Code session
  participant OG as Organizing guide
  D->>PU: asks Claude Code to organize the file, which reaches the session as in S1 (Message) [S2]
  CC->>OG: follows the guide [P7.2]
  CC->>MD: calls the read tool for each frame of the page, which reads as in S1 (File, Layer) [P1.1]
  MD-->>CC: the reads (Design read) [P1.1]
  opt the reads list a fact that the file doesn't hold, such as which frames show one page at other widths [P1.8]
    CC->>MD: ends the turn with the question, which reaches the designer as in S1 (Message) [P1.8]
    D->>PU: answers, which reaches the session as in S1 (Message) [P1.8]
  end
  loop each step, of variables, then styles, then components [P5.4]
    CC->>MD: calls the change tool with the step, whose changes include the name suffixes of widths and themes (File, Step, Change) [P3.4]
    MD->>SV: asks the step (File, Step) [P5.4]
    SV->>OR: has it check the step's place in the order (Step) [P5.4]
    alt the step's kind comes before a kind already taken in this turn [P5.4]
      OR-->>SV: refuses, naming the order (Step) [P5.4]
      SV-->>MD: the refusal (Step) [P5.4]
    else the step is in order [P5.4]
      SV->>PU: asks a capture of the layers that the changes touch, which goes as in S1 (Layer) [P5.1]
      PU->>SV: answers with the capture (Capture) [P5.1]
      SV->>OR: has it check each change against the capture (Step, Capture) [P5.1]
      alt a change would alter a value that the look rests on [P5.1]
        OR-->>SV: refuses the step, naming the change and the value (Change) [P5.1]
        SV-->>MD: the refusal (Change) [P5.1]
      else every change keeps the values that the look rests on [P5.1]
        OR-->>SV: the frames that the step touches (Layer) [P5.2]
        SV->>PU: asks an image of each frame, which goes as in S1 (Layer) [P5.2]
        PU->>SV: answers with the images before (Image) [P5.2]
        SV->>PU: asks the changes (Step) [P5.1]
        PU->>PM: asks the changes (Step) [P5.1]
        alt a font that a change needs isn't in Figma [P5.1]
          PM-->>PU: refuses the step with nothing changed, naming the font (Step) [P5.1]
          PU->>SV: answers with the refusal (Step) [P5.1]
          SV-->>MD: the refusal (Step) [P5.1]
        else every font is there [P5.1]
          PM-->>PU: done, as one step of Figma's undo (Step) [P5.5]
          PU->>SV: answers (Step) [P5.1]
          SV->>PU: asks the images after, which go as before (Layer) [P5.2]
          PU->>SV: answers with the images after (Image) [P5.2]
          SV->>OR: has it judge the step by the images (Image) [P5.2]
          OR->>LC: has it compare each frame's images before and after (Image) [P5.2]
          LC-->>OR: the frames that differ (Layer) [P5.2]
          alt a frame differs [P5.3]
            OR-->>SV: the changes back to the values captured before (Step, Change) [P5.3]
            SV->>PU: asks those changes, which go as above (Step) [P5.3]
            PU->>SV: answers (Step) [P5.3]
            SV-->>MD: the step taken back, naming the frames that differed (Step, Layer) [P5.3]
          else no frame differs [P5.2]
            OR-->>SV: the step kept (Step) [P5.2]
            SV-->>MD: done (Step) [P5.2]
          end
        end
      end
    end
    MD-->>CC: the answer (Step) [P5.1]
  end
  CC->>MD: ends the turn with what it organized, which reaches the designer as in S1 (Message) [S2]
  MD->>SV: posts the reply, which ends the turn's order of steps (Message) [P5.4]
```

Strategies:

- The order of the steps runs within one turn, and begins again with the next turn. [P5.4]\
  Intent: the designer has frames added later organized in a later request.
- Where the plugin stops answering after a step's changes, the server tells the session that the
  step stands unchecked, and names Figma's undo as the way back. [P5.5, P8.2]\
  Intent: the designer knows of each step that no check judged, and takes it back with the undo
  they know.
- A frame without Auto Layout stays as it is, and goes with its positions. [P5.6]\
  Intent: the designer chooses where to use Auto Layout, and a frame drawn at one width still
  looks as drawn at that width.

#### S3: the design built in the project's code

```mermaid
sequenceDiagram
  actor D as designer
  participant PU as Plugin UI
  participant PM as Plugin main
  participant SV as Server
  participant DR as Design reader
  participant TM as Target mapping
  participant TE as Target measure
  participant HB as Headless browser
  participant FC as Fidelity check
  participant MD as Mod
  participant CC as Claude Code session
  participant TG as Target guide
  D->>PU: asks Claude Code to build the selected design, which reaches the session as in S1 (Message) [S3]
  CC->>TG: follows the guide of the target that the project's code uses (Target) [P6.2]
  CC->>MD: calls the code tool for the file, the layers, and the target (File, Layer, Target) [P2.1]
  MD->>SV: asks the code (File, Layer, Target) [P2.1]
  alt no target has that name [P6.3]
    SV-->>MD: refuses, naming the targets there are (Target) [P6.3]
  else the target is there [P6.3]
    SV->>DR: has the layers read, which goes as in S1 (Capture) [P6.1]
    DR-->>SV: the read (Design read) [P6.1]
    SV->>TM: has it map the read (Design read) [P2.1]
    TM-->>SV: the code, with each element marked with its layer, each value that it approximates, and each layer whose look the target can't write (Mapped code, Element map, Layer) [P1.2]
    opt the target can't write a layer's look [P1.2]
      SV->>PU: asks an image of each such layer, which goes as in S1 (Layer) [P1.2]
      PU->>SV: answers with the images (Image) [P1.2]
    end
    Note over SV: keeps the code and the images with the read in the work folder [P2.3]
    SV-->>MD: the code and the read (Mapped code, Design read) [P2.1]
  end
  MD-->>CC: the code and the read, or the refusal (Mapped code, Design read) [P2.1]
  opt the read lists a fact that the file doesn't hold, such as where a width starts [P1.8]
    CC->>MD: ends the turn with the question, which reaches the designer as in S1 (Message) [P1.8]
    D->>PU: answers, which reaches the session as in S1 (Message) [P1.8]
    CC->>MD: calls the mode tool with the answer (File, Mode) [P1.9]
    MD->>SV: asks to keep it (File, Mode) [P1.9]
    SV->>PU: asks to keep it (Mode) [P1.9]
    PU->>PM: asks to keep it (Mode) [P1.9]
    PM-->>PU: kept in the file (Mode) [P1.9]
    PU->>SV: answers (Mode) [P1.9]
    SV-->>MD: kept (Mode) [P1.9]
    MD-->>CC: kept, after which Claude Code calls the code tool again (Mode) [P1.9]
  end
  Note over CC: fits the code into the project's files, names, and elements, keeping each element's mark of its layer, and copies each image it uses into the project [P2.2]
  loop until the check finds no difference, or Claude Code names each difference left [P2.3]
    CC->>MD: calls the check tool with the address where the project serves the built page (Target) [P2.3]
    MD->>SV: asks the check (Target) [P2.3]
    SV->>TE: has it measure the built page at the read's widths and themes (Design read, Mode) [P1.7]
    TE->>HB: has it open the address with each width as its viewport, and each theme applied as the target's mapping writes themes (Mode) [P1.7]
    HB-->>TE: each marked element's layer, box, colors, and text values (Element map) [P2.3]
    TE-->>SV: the values that each layer whose mark it found shows (Measurement) [P6.2]
    SV->>FC: has it compare them with the read kept, given the values that the code approximates (Measurement, Design read, Mapped code) [P2.3]
    FC-->>SV: each value that differs, with both values, and each layer whose mark isn't in the built page, and apart from those, each approximated value (Difference) [P2.3]
    SV-->>MD: the differences (Difference) [P2.3]
    MD-->>CC: the differences (Difference) [P2.3]
    opt a value differs, or a layer's mark isn't in the built page [P2.3]
      Note over CC: mends the project's code where it differs [P2.2]
    end
  end
  CC->>MD: ends the turn with what it built (Message) [S3]
  MD->>SV: posts the reply (Message) [P3.2]
  SV->>PU: sends the reply, with the last check's differences, or that no check ran (Message, Difference) [P2.4]
  PU->>D: shows the reply and the check's result (Message, Difference) [P2.4]
```

Strategies:

- Claude Code takes each value as the mapped code gives it, keeps each element's mark of its
  layer, as the target guide leads it, and chooses only what the values leave open, such as which
  element a layer is, and the file and the names that the project would give it. [P2.2, P2.3]\
  Intent: the code looks as the design does, reads as the project's own code, and lets the check
  find each layer's element.
- The check renders the built page and reads each layer's values from what the page shows, so
  that it checks the mapping and the code that Claude Code fitted into the project at once.
  [P2.3]\
  Intent: a fault of a rule and a fault of the fitting both show as a value that differs.
- The target measure opens the address where the project serves the built page, which Claude Code
  gives, sets each width by the browser's viewport, and applies each theme as the same target's
  mapping writes themes. [P1.7, P2.3]\
  Intent: however the project builds and serves its code, the check measures the page that it
  serves in every width and theme that the read holds.
- The work folder lies at the top of the project's repository and tells Git itself to ignore all
  that it holds. [P4.1]\
  Intent: the designer's repository changes nowhere but where the code goes.\
  Over: a line in the list of files that the project tells Git to ignore, as it changes the
  designer's repository.
- Claude Code copies each image that the code uses to where the project keeps its pictures. [P2.2]\
  Intent: the project gets only what its code uses.

#### S4: Claude Code brought into Figma

```mermaid
sequenceDiagram
  actor D as designer
  participant CC as Claude Code session
  participant UP as /utsushi:up
  participant MD as Mod
  participant PS as Plugin setup
  participant SV as Server
  participant PU as Plugin UI
  participant PM as Plugin main
  opt the designer opens the plugin before /utsushi:up, or after the session that started the server ended [P8.2]
    D->>PU: opens the plugin in Figma [S4]
    PU-xSV: loads its page, and no server answers [P8.2]
    PU->>D: tells the designer to run /utsushi:up in Claude Code in their project, and then to open the plugin again [P8.2]
  end
  D->>CC: types /utsushi:up in their project [S4]
  CC->>UP: follows the skill [S4]
  CC->>MD: calls the start tool [S4]
  Note over MD: copies the plugin's build from where Claude Code installed Utsushi to Utsushi's data folder [P3.7]
  MD->>SV: starts it, with the key from Utsushi's data folder, made at the first start, the session's folder, and the address that fits where the session runs (Key) [P4.2, P3.8]
  Note over SV: places the work folder at the top of the project's repository [P4.1]
  alt the server of another session holds the port that the plugin's manifest names [P3.2]
    SV-->>MD: refuses, naming that another session's server holds the port [P8.2]
    MD-->>CC: the refusal, which asks the designer to end that session, or to talk from it [P8.2]
  else another program uses the port [S4]
    SV-->>MD: fails, naming the port [P8.2]
    MD-->>CC: the failure, which asks the designer to free the port [P8.2]
  else the port is free [S4]
    SV-->>MD: ready [S4]
    alt the session runs inside sbx [P3.8]
      MD->>SV: asks, through the host's port, the digest of the key that only its own server gives [P3.8]
      SV-->>MD: the digest, where the port is published to the host [P3.8]
      MD-->>CC: the key, the sandbox's name, and the command that publishes the port to the host where no digest came back (Key) [P3.8]
      CC->>PS: asks which folder to propose [P3.8]
      PS-->>CC: utsushi in a folder that sbx shares with the host, or utsushi-figma where a folder named utsushi that it didn't make lies there [P3.8]
      CC->>D: tells the key and the command to run on the host, and proposes the folder (Key) [P3.8]
      D->>CC: says yes, or names another folder [P3.8]
      CC->>PS: has it put the plugin's build in that folder [P3.8]
      alt the folder lies outside every folder that sbx shares with the host [P3.8]
        PS-->>CC: refuses, naming the shared folders to choose from [P8.2]
        CC->>D: asks for a folder among them, which goes as above [P8.2]
      else the folder lies in one that sbx shares with the host [P3.8]
        PS-->>CC: where the manifest lies, by the path that names it on the host too [P3.8]
        CC->>D: tells to open the plugin, imported from there the first time [P3.7]
      end
    else the session runs outside sbx [P3.8]
      MD-->>CC: the key, and where the plugin's manifest lies in Utsushi's data folder (Key) [P3.7]
      CC->>D: tells the key, and to open the plugin, imported from there the first time (Key) [P3.7]
    end
    D->>PU: opens the plugin in Figma [S4]
    PU->>SV: loads its page, which the server of the installed update serves [P3.7]
    PU->>PM: asks the key it keeps, the file it's open in, and its version of the protocol (Key, File) [P4.2]
    PM-->>PU: the key, where it keeps one, the file, and its version of the protocol (Key, File) [P8.1]
    PU->>SV: connects with the key, the file, and the plugin main's version of the protocol (Key, File) [P8.1]
    alt the plugin main's version isn't the server's [P8.1]
      SV-->>PU: refuses, naming both versions [P8.1]
      PU->>D: asks the designer to import the manifest again, from the place that /utsushi:up named [P3.7]
    else the plugin keeps no key, or not the mod's [P4.2]
      SV-->>PU: refuses [P4.2]
      PU->>D: asks for the key [P4.2]
      D->>PU: pastes the key that /utsushi:up gave (Key) [P4.2]
      PU->>PM: has it keep the key (Key) [P4.2]
      PU->>SV: connects with that key, which goes as above (Key, File) [P4.2]
    else the key and the version are the server's [P4.2]
      SV-->>PU: takes the connection, with the messages of this run so far (Message) [P3.2]
    end
  end
```

Strategies:

- The plugin goes only by import from its manifest in the Figma desktop app. [P3.1]\
  Intent: the designer runs the plugin on the free plan, with no listing to wait for.\
  Over: a listing in Figma Community, as Figma's review rejects a plugin that gives AI access to
  files outside Figma's own MCP server. Over a private plugin too, as it needs the Organization
  plan.
- At each start, the mod copies the plugin's build from where Claude Code installed Utsushi to one
  place in Utsushi's data folder that no update moves, and the designer imports the manifest from
  there, which `/utsushi:up` names. [P3.7]\
  Intent: the designer imports the plugin from one place, which always holds the plugin built with
  the server it meets.\
  Over: the import from where Claude Code installed Utsushi, as that folder's path holds Utsushi's
  version, so that each update would ask the designer to import the manifest again.
- The manifest names as the plugin's UI only a page that loads the plugin UI from the server into
  the plugin's window. The plugin UI talks with the plugin main as Figma's docs give for a UI at an
  address of its own. Where the plugin main's version of the protocol isn't the server's, the
  plugin asks the designer to import the manifest again from the same place. [P3.7]\
  Intent: each update of the plugin UI reaches the designer at the next open of the plugin, and an
  update of the plugin main asks for the one step that brings it.\
  Over: the whole plugin UI in the build that the designer imports, as Figma keeps using the code
  of a plugin imported from its manifest until the designer imports the manifest again, so that
  the copy at each start would bring no update.
- The plugin tells the designer to run `/utsushi:up` where no server answers at its address.
  [P8.2]\
  Intent: the designer learns the one step that starts Utsushi, whether they opened the plugin
  first or the session that started the server ended.
- The server listens on the one port that the plugin's manifest names: on the loopback address
  outside sbx, and on every address of the sandbox inside sbx. The mod tells that the session runs
  inside sbx by the sandbox's name, which sbx sets in the session's environment as SANDBOX_NAME,
  as spot's mod does. [P4.1, P3.8]\
  Intent: only the designer's computer reaches the server, and the plugin reaches it with no
  setting. Inside sbx, the Figma desktop app on the host reaches the server through the port that
  the designer publishes to the host, and the key keeps out every request but the plugin's.\
  Over: a free port, as the manifest names each address that the plugin may reach. Over the
  loopback address inside sbx, as a port published to the host doesn't reach it, which the user's
  try found.
- Inside sbx, `/utsushi:up` gives the command of sbx that publishes the server's port to the host
  under the same number, unless the mod's check through the host finds that the port already
  reaches its own server, as spot's `/spot:up` does. [P3.8]\
  Intent: the designer takes the step on the host only where the plugin needs it, and a port that
  another server answers at never passes for published.
- Inside sbx, `/utsushi:up` proposes a folder in a folder that sbx shares with the host, where the
  same path names the same folder on both, and on the designer's yes, the plugin setup puts the
  plugin's build there, and `/utsushi:up` names the manifest's path. The proposed folder is
  `utsushi` in the shared folder, or `utsushi-figma` where a folder named `utsushi` lies there that
  the plugin setup didn't make, such as a clone of Utsushi's own repository. The plugin setup
  refuses a folder outside the shared folders, naming them. Outside sbx, the plugin's build stays
  in Utsushi's data folder, and nothing is asked. [P3.8, P3.7]\
  Intent: the Figma desktop app on the host imports the manifest by the very path that
  `/utsushi:up` names, Utsushi writes on the host only where the designer agreed, and never into
  a folder of the designer's own.\
  Over: keeping the plugin's build only in Utsushi's data folder inside sbx, as the host's Figma
  desktop app doesn't see that folder, which the user's try found.

#### S5: a target added

```mermaid
sequenceDiagram
  actor M as maintainer
  participant TG as Target guide
  participant TM as Target mapping
  participant TE as Target measure
  participant CC as Claude Code session
  participant MD as Mod
  participant SV as Server
  participant DR as Design reader
  participant FC as Fidelity check
  M->>TM: adds a mapping under the target's name, tested on design reads (Target, Design read) [P6.2]
  M->>TE: adds a measure under the same name, tested on built pages (Target, Element map) [P6.2]
  M->>TG: adds a guide under the same name (Target) [P6.2]
  CC->>TG: follows the new guide (Target) [P6.2]
  CC->>MD: calls the code tool for the new target (File, Layer, Target) [P6.3]
  MD->>SV: asks the code, which captures as in S1 (File, Layer, Target) [P6.3]
  SV->>DR: has the layers read, as for every target (Capture) [P6.1]
  DR-->>SV: the read (Design read) [P6.1]
  SV->>TM: finds the mapping by the target's name, and has it map the read (Design read) [P6.3]
  TM-->>SV: the code (Mapped code) [P6.3]
  SV-->>MD: the code and the read (Mapped code, Design read) [P6.3]
  MD-->>CC: the code and the read (Mapped code, Design read) [P6.3]
  CC->>MD: calls the check tool, which goes as in S3 (Target) [P6.3]
  MD->>SV: asks the check (Target) [P6.3]
  SV->>TE: finds the measure by the target's name, and has it measure the built page (Design read) [P6.3]
  TE-->>SV: the values that each layer shows (Measurement) [P6.2]
  SV->>FC: has it compare them with the read kept, as for every target (Measurement, Design read) [P6.2]
  FC-->>SV: each value that differs (Difference) [P2.3]
  SV-->>MD: the differences (Difference) [P2.3]
  MD-->>CC: the differences (Difference) [P2.3]
```

Strategies:

- A mapping's unit tests take design reads as their input, measure the mapped code with the
  target's measure, and run the fidelity check on it. [P6.3, P2.3]\
  Intent: the maintainer builds and tests a target with no Figma file at hand, and each rule of a
  mapping is checked by the values it gives.

#### S6: the file seen before a build

```mermaid
sequenceDiagram
  actor D as designer
  participant PU as Plugin UI
  participant PM as Plugin main
  participant SV as Server
  participant DR as Design reader
  participant FK as File check
  D->>PU: selects layers or edits the page in Figma, with the plugin open (Layer) [S6]
  PU->>PM: asks the layers selected, the frames that hold them, and whether the page changed (Layer) [P9.1]
  PM-->>PU: the layers, the frames, and whether the page changed (Layer) [P9.1]
  opt the frames aren't those shown, or the page changed and the edits have settled [P9.1]
    PU->>PM: asks a capture of the frames (Layer) [P9.1]
    PM-->>PU: Figma's values of the frames, or why it has none (Capture) [P9.1]
    PU->>SV: hands over what the plugin main gave, under the key (Key, Capture) [P4.2]
    alt the plugin main has no values of the frames [P8.2]
      SV-->>PU: refuses, naming why and what the designer does next [P8.2]
      PU->>D: shows the refusal in place of the layers [P8.2]
    else the capture is there [P9.1]
      SV->>DR: has it read the capture (Capture) [P1.1]
      DR-->>SV: the read (Design read) [P1.1]
      SV->>FK: has it judge the frames (Capture, Design read) [P9.1]
      FK-->>SV: each layer's condition with its reasons, and the layers that a change of each token and component reaches (Condition, Token, Component, Layer) [P9.2]
      SV-->>PU: the same (Condition, Token, Component, Layer) [P9.1]
      PU->>D: shows them beside the conversation (Condition, Token, Component, Layer) [P9.1]
    end
  end
  opt the designer picks a token or a component [P9.2]
    D->>PU: picks it (Token, Component) [P9.2]
    PU->>D: shows each layer that a change of it reaches (Layer) [P9.2]
  end
  opt the designer selects a layer in the plugin UI [P9.3]
    D->>PU: selects it, at any depth (Layer) [P9.3]
    PU->>PM: asks to select it (Layer) [P9.3]
    PM-->>PU: selected in Figma (Layer) [P9.3]
  end
  opt the designer asks about the layer, or asks to mend it [P9.3]
    D->>PU: sends the message, which reaches the session as in S1 with the layer (Message, File, Layer) [P9.3]
  end
```

Strategies:

- The plugin UI shows the frames that hold the selected layers, and captures them again only when
  the selection moves to other frames or the designer's edits settle. The layers that a change
  reaches are those of the frames shown. [P9.1, P9.2]\
  Intent: the designer sees the page they work on as it stands, and a click inside a frame costs no
  capture.
- The plugin UI and Figma share one selection: a layer selected in either is selected in both. The
  plugin UI shows a use of a component as one layer, which stands for the layers inside it.
  [P9.3]\
  Intent: the designer and Claude Code mean the same layer, even one that's hard to reach on the
  canvas, and a use shows only what it changes, as its component gives the rest.

### Deployment

![Utsushi's deployment](images/deployment.svg)

![Utsushi's deployment inside a Docker Sandbox](images/deployment-sbx.svg)

Utsushi starts when the designer types `/utsushi:up` in a Claude Code session in their project,
and opens the Utsushi plugin in the Figma desktop app.

Strategies:

- The designer first installs Claude Code, Bun, and the Figma desktop app, then installs Utsushi
  in Claude Code from this repository's marketplace, and imports the plugin's manifest in the
  Figma desktop app once, from Utsushi's data folder, or inside sbx from the folder shared with
  the host that `/utsushi:up` names, after the first `/utsushi:up`. [P3.6, P3.7, P3.8]\
  Intent: the designer sets Utsushi up with the tools they already use, and builds nothing.
- The designer may run Claude Code inside a Docker Sandbox (sbx) on their computer, where the
  session, Bun, Utsushi's install folder, and Utsushi's data folder lie in the sandbox, and the
  Figma desktop app stays on the host, as the second figure shows. [P3.8]\
  Intent: a designer who keeps Claude Code in a sandbox uses Utsushi with the steps on the host
  that S4 gives, and nothing else of Utsushi changes.
- The Figma plugin's build, with the plugin UI's page that the server serves, lies inside what
  Claude Code installs, and CI fails where the build differs from its source. [P3.6]\
  Intent: the designer imports the plugin as it ships, and each release holds the build of its
  own source.\
  Over: a build that Git ignores and the designer makes, as each designer would then need the
  tools that build it, and a step at each update.
- Utsushi runs on macOS and Windows, with the Figma desktop app. [P3.1]\
  Intent: a designer uses Utsushi wherever they can import a plugin from its manifest.\
  Over: support for Linux, as Figma makes no desktop app for it, and only the desktop app imports
  a plugin from its manifest.\
  Assumption: the mod's Unix socket works on Windows, which no run has checked yet.
- The check renders the built page in a headless browser that Utsushi fetches into its data
  folder at its first use, from Google's Chrome for Testing downloads, at the version that Utsushi
  pins. [P2.3]\
  Intent: each check reads the values that the same browser gives, with nothing that the designer
  installs for it.\
  Over: the designer's own browser, as its kind and version differ from one designer to the next,
  and so would the values that a check reads.
- The mod and the server write their logs in Utsushi's data folder, and the plugin writes its log
  to the console of the Figma desktop app. [P8.2]\
  Intent: the designer or the maintainer who meets a fault finds what each part did in one known
  place, even where the plugin reaches no server.
- CI runs every check on Linux, and the unit tests again on macOS and Windows. [P7.1, P3.1]\
  Intent: every check runs beside the repository's other checks on a system without Figma, as
  every decision lies in a part that a test runs without Figma or Claude Code, and the runs on
  macOS and Windows find each fault that only those systems show before a release.
- During the work, the maintainer has Claude Code load Utsushi from the worktree in place of the
  marketplace's copy, builds the Figma plugin into it, and imports that manifest in the Figma
  desktop app. [S5]\
  Intent: the maintainer runs each change whole before it ships, on the same parts that the
  designer gets.

### Directory structure

```text
.claude-plugin/marketplace.json  makes this repository the marketplace that Claude Code installs Utsushi from
.github/workflows/               the checks that CI runs, the build compared with its source among them
plugins/utsushi/                 what Claude Code installs for the designer, as it stands
├── .claude-plugin/plugin.json
├── hooks/                       the mod
├── scripts/                     what the mod runs at each start to ready Utsushi's data folder and copy the plugin's build there, to a place that no update moves
│   └── setup.sh                 the plugin setup, which puts the plugin's build in a folder shared with the host inside sbx
├── protocol/                    the protocol that the mod, the server, and the plugin share, with its version
├── server/                      the server on Bun
│   ├── conditions.ts            the file check's rules of a layer's condition
│   ├── definitions.ts           the file check's reach of a change of each token and component
│   ├── design/                  the design reader
│   ├── organize/                the organizer
│   ├── look/                    the look check
│   ├── fidelity/                the fidelity check
│   └── targets/<target>/        the mapping and the measure of each target, such as html-css
├── skills/
│   ├── up/                      /utsushi:up
│   ├── organize/                the organizing guide
│   └── <target>/                the guide of each target, by its mapping's name
└── figma/                       the Figma plugin's build and manifest, which the designer imports, and the plugin UI's page, which the server serves
figma/                           the source of the Figma plugin
├── manifest.json
├── build.ts                     the build of the Figma plugin into plugins/utsushi/figma/, by bun run build
├── solid.ts                     how Solid's compiler turns the plugin UI's components into code, for the build and for the unit tests
├── src/main/                    the plugin main
└── src/ui/                      the plugin UI, built with Solid, and the page that loads it into the plugin's window
tests/                           every test, apart from what Claude Code installs
├── unit/<part>/                 the unit tests of each part, such as server/ or figma/
├── security/                    the security tests of the server
├── contract/                    the recorded steps of Claude Code's mod engine, Figma's Plugin API, and the headless browser, with their doubles
├── coverage/                    the count of the lines and branches that the unit tests run, by bun run coverage
├── fixtures/                    the captures, design reads, and built pages that the tests share
└── e2e/                         the records of the user's E2E runs
docs/                            the documents for the designers and the maintainers
```

Strategies:

- One repository holds the Claude Code plugin and the source of the Figma plugin, and both build
  from the one module of their protocol. [P8.1]\
  Intent: the protocol changes in one place, and both sides of a release speak the same version.\
  Over: a repository for the Figma plugin, as the versions of two repositories could drift apart.
- The source of the Figma plugin lies apart from its build, which lies inside what Claude Code
  installs. [P3.6, P7.3]\
  Intent: the designer gets the plugin ready to import, and no source that doesn't run.
- The tests lie apart from what Claude Code installs. [P7.3]\
  Intent: Claude Code copies only the Claude Code plugin's folder to the designer's computer, so
  no test reaches it.
- Each target's mapping and measure share one folder by the target's name, and its guide takes
  the same name. [P6.3]\
  Intent: a new target adds its folders, and changes no other.
- The plugin UI is built with Solid, in the layers of spot's page. [P3.2]\
  Intent: spot's elements for a conversation, and their tests, serve again.\
  Over: a page built with React, as spot's elements and their tests would then be written again.

## Test strategy

| Check | Test target | Kind | When | Exit criteria or measure |
|---|---|---|---|---|
| Lint | Parts | Quality | During the work | 0 findings. |
| Static analysis | Parts | Quality | During the work | 0 findings. |
| Complexity analysis | Parts | Quality | During the work | A cognitive complexity of 15 at most for each function. |
| Unit testing | Parts | Quality | During the work | Every case passes. |
| Code coverage | Parts | Quality | During the work | 100% statement (C0) and branch (C1) coverage. |
| Data compatibility testing | Parts | Quality | During the work | The product reads, without loss, the widths and themes that each earlier version kept in a Figma file. |
| Security testing | Architecture | Quality | During the work | The server refuses each request without the key, other than a request for the plugin UI's page or the mod's check of the port published from sbx, which gets only a digest of the key, or naming a host or a port other than its own, and Utsushi sends the file's values nowhere but the designer's own Claude Code session. What Claude Code sends its model lies outside Utsushi and this check. |
| Contract testing | Architecture | Quality | Apart from the work | For each recorded step, Claude Code's mod engine, Figma's Plugin API, and the headless browser give the same result as their doubles. |
| Scenario testing | Product | Quality | At stages | The user's E2E run in the Figma desktop app, with the plugin imported from where `/utsushi:up` names, reaches its result with no stop that a fault caused, and the page built shows each value of the design read. |
| Installation testing | Product | Quality | At stages | The documented steps install, update, and uninstall Utsushi in Claude Code, and import the plugin in the Figma desktop app once, after which an update of Utsushi reaches the plugin with no import again, and an update that changed the plugin main asks for the import again, on a fresh system. |
| Configuration testing | Product | Quality | At stages | Every unit test and the user's E2E run pass on macOS and on Windows, and the user's E2E run passes from a session inside sbx too. |
| Conformance and compliance testing | Product | Quality | During the work | Claude Code's validation of the Claude Code plugin and the marketplace finds 0 faults. |
