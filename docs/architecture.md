# Utsushi architecture

## User stories

- S1: the designer wants to talk with Claude Code from inside Figma about the part of the design
  they point at, and get answers from what the file holds.
- S2: the designer wants their file organized into variables, styles, and components with its look
  unchanged, so that building with Auto Layout is all they do for Claude Code.
- S3: the designer wants their design built as it is, in the code their project uses.
- S4: the designer wants to bring Claude Code into the Figma they already use, on Figma's free
  plan.
- S5: the maintainer wants to add another kind of code to build designs in, WordPress for one,
  or a frontend framework, while how Utsushi reads Figma and each kind already there stay as they
  are.

## Solution strategy

### Principles

Utsushi links the designer's Figma to their own Claude Code session, and hands Claude Code each
value of the design as Figma holds it, by the name that the file gives it, so that Claude Code
builds and organizes the design from Figma's facts and never from a look it guesses.

- P1: the file's facts, never a guess
  - P1.1: Claude Code gets each value that Figma holds for the layers it reads, and a picture only
    of a look that no value carries, drawn by Figma itself.
  - P1.2: a value that the file ties to a color or number variable, a font variable, a text style,
    or an effect style goes by that name with its value, and every other value goes as Figma
    holds it.
  - P1.3: what Utsushi can't read reaches Claude Code as unread, with the layer it belongs to,
    and nothing stands in its place.
  - P1.4: each fact goes once: a part that the file defines once goes once, with every variant,
    and each use of it says which part, which variant, and what the use changes.
  - P1.5: the same values give the same code every time, and Claude Code decides only what the
    values leave open, such as what a layer is for and where its code lies in the project.
  - P1.6: Claude Code asks the designer for each value that the code needs and the file doesn't
    hold, such as the width at which one width's design gives way to the next, and the file keeps
    the answer.
- P2: the designer's own tools, on the free plan
  - P2.1: all of Utsushi works on Figma's free plan, with nothing that a paid plan or a seat
    brings.
  - P2.2: the designer talks from inside Figma with the Claude Code session they started, and
    reads each reply there.
  - P2.3: the designer's messages reach the session one at a time, each in a turn of its own.
  - P2.4: the end of the name of a frame or a variable gives its width or its theme, the same
    ending for both, as the free plan gives a collection one mode, and where a file has modes, a
    mode's name counts as such an ending.
- P3: the design stays with the designer
  - P3.1: the file's values go from Figma to the designer's own Claude Code session through their
    own computer, and Utsushi sends them nowhere else.
  - P3.2: only the plugin that the designer links to Utsushi once can put words into the session
    or answer what the session asks of the file.
- P4: the look kept
  - P4.1: each change that Claude Code makes to the file keeps every value that the look rests on,
    and the plugin refuses a change that would alter one.
  - P4.2: an image of each frame, drawn by Figma before and after the changes, shows that the look
    stayed, and images compare nothing else.
  - P4.3: Claude Code organizes the file into variables first, then styles, then components.
  - P4.4: the designer takes back each step of the organizing with Figma's own undo.
  - P4.5: the designer builds layout with Auto Layout, and Claude Code names, ties, and groups the
    rest, the endings of widths and themes among it, asking the designer only what the file can't
    tell, such as which frames show one page at other widths.
- P5: one reading for every kind of code
  - P5.1: what Utsushi reads of a design is the same whatever kind of code it's built in.
  - P5.2: a kind of code comes with its own rules for turning the reading into code and its own
    guide for Claude Code, and adding one changes nothing that reads Figma or serves another kind.

### Concept model

![Utsushi's concepts](images/concept-model.svg)

- Key\
  Links one copy of the plugin to Utsushi, so that only the designer's own plugin speaks to the
  session.
- Message\
  Words that the designer sends from Figma, with the layers selected as they sent them, or the
  session's reply to them.
- Capture\
  Figma's values of the layers read, and of each variable, style, and component that they use, in
  Figma's own shape.
- Design read\
  What Claude Code gets of the layers read, in a form that no kind of code depends on.
- Unread value\
  A value that Utsushi couldn't read, with the layer it belongs to, so that Claude Code knows what
  it lacks.
- Layer\
  One layer of the design with its values and the layers inside it, such as a frame, a text, or a
  use of a component.
- Component\
  A part that the file defines once, with every variant, which a layer uses with the values it
  changes.
- Token\
  A value that the file names by a color or number variable, a font variable, a text style, or an
  effect style, with its value for each mode, or the token it stands for.
- Raw value\
  A value of a layer that no token names, in Figma's own terms, such as a position outside Auto
  Layout or a color tied to nothing.
- Mode\
  A width or a theme that a token takes a value for, and that a frame is drawn for.
- Image\
  A picture of a layer: a look that no value carries, or a frame before and after a change, drawn
  by Figma, or a picture that the file holds.
- Target\
  A kind of code that Utsushi builds designs in. It comes with its own rules and guide. HTML and
  CSS is the first target.
- Mapped code\
  The target's code for the values of a design read, which Claude Code fits into the project.
- Change\
  One organizing step on the file, such as tying a layer's color to a variable of the same value.

Strategies:

- Tokens are color and number variables, string variables whose scopes are a font family or a
  font style, text styles, and effect styles, and each other variable or style that a layer uses
  goes as the raw value it gives, such as a paint style, a grid style, or a variable of text
  content, of true or false, or of motion. [P1.2]\
  Intent: the code names each value that the file names for reuse, and every other value still
  reaches Claude Code whole.\
  Over: paint styles as tokens, as a paint style can stack several paints, where a variable gives
  one color one name.
- A token that stands for another goes as a reference to that token. [P1.4]\
  Intent: the code keeps the file's layers of names, such as a button's color that stands for a
  brand color.
- A token takes a value for each mode from the file's modes where a collection has more than one,
  and on the free plan from the ending of the name of its collection or of itself, and a frame
  takes its width from the ending of its name. [P2.4]\
  Intent: one token and one page carry every width and theme, so that a change to one width or
  theme reaches the code in one place.\
  Over: modes alone, as the free plan gives a collection one mode. Over sections around the frames
  of one page too, as sections would then no longer arrange the canvas, and no section can hold a
  variable. Over pairs kept in the plugin as well, as the file then doesn't show them.
- The file keeps each width and theme, with the ending of its name and, for a width, where it
  starts, as data of the plugin. [P1.6, P2.4]\
  Intent: every reading and every target finds the same widths and themes, and the designer
  answers each once.
- A component goes in the design read once, with every variant, and each layer that uses it names
  the component, the variant, and the values it changes. [P1.4]\
  Intent: Claude Code builds each part once, with the states that no page shows, such as a hover.
- A layer whose look no value carries, such as a vector drawing, goes as an image that Figma draws,
  and a picture that the file holds goes as its own file. [P1.1]\
  Intent: what Claude Code can't build from values still looks as the designer drew it.
- A design read holds each unread value with its layer and the kind of value it is. [P1.3]\
  Intent: Claude Code tells the designer what it lacks, instead of filling it in.
- The design read keeps Figma's own name for each value, and its form changes only by adding.
  [P5.1]\
  Intent: each value traces back to Figma, and each target keeps working as the form grows.

### Components

![Utsushi's components](images/components.svg)

- /utsushi:up (prompt)\
  Starts Utsushi for the session, and tells the designer how to link the plugin.
- Mod (Claude Code mod)\
  Carries the designer's words into the session and its replies out, and gives Claude Code the
  tools that read and change the file.
- Server (script on Bun)\
  Is the one meeting point of the plugin and the session, and lets in only the linked plugin.
- Design reader (script)\
  Answers for what of Figma's values Claude Code gets, and in what form: which values are tokens,
  and which go raw.
- Target mapping (script, one a target)\
  Turns a design read into its target's code by rules that give one result for each value.
- Look check (script)\
  Finds each frame that looks different after a step from how it looked before.
- Target guide (prompt, one a target)\
  Leads Claude Code to fit the mapped code into the project, deciding only what the values leave
  open.
- Organizing guide (prompt)\
  Leads Claude Code through organizing the file, keeping its look.
- Plugin UI (Solid page in Figma)\
  Gives the designer the conversation inside Figma, and carries the server's asks to the plugin
  main.
- Plugin main (Figma plugin code)\
  Is the only part that reaches into the Figma file: it captures values, has Figma draw images,
  and makes each change only where the look stays.

Strategies:

- The shape of spot in lovaizu/ccpm, with its parts reused where they fit: a mod in the session,
  a server on Bun that the mod starts, and a page that connects to the server. [S1, P2.1]\
  Intent: the session and the plugin meet, though a mod can't listen for a connection, and the
  plugin, inside Figma, can't start the server or the mod.\
  Over: the Model Context Protocol (MCP) server of Figma, and Framelink, as both read through the
  REST API of Figma, which allows a file on the free plan about 20 calls a month, and the tool of
  that MCP server that changes a file needs a paid plan. Over grab/cursor-talk-to-figma-mcp too, as it
  holds no rules for a faithful reproduction.
- Each decision about Figma's values lies in the design reader, the target mappings, and the look
  check, and the mod, the server, and the plugin only carry what they decide. [P5.1]\
  Intent: a test runs each decision without Claude Code or Figma, and a change to Claude Code's
  engine or to Figma's Plugin API changes only the part that meets it.
- The plugin main hands over Figma's values in Figma's own shape, and the design reader alone
  turns them into a design read. [P5.1]\
  Intent: a change to the Plugin API, on Figma's schedule, and a change to the form, on the
  targets' needs, each change one part.\
  Over: the plugin making the design read, as it would then change for both reasons.
- Each target's code comes from its mapping by rules that give one result for each value, such as
  Auto Layout as a flexbox and a token as a custom property in CSS, and Claude Code fits that code
  into the project's own files, names, and elements. [P1.5]\
  Intent: the same design gives the same values in code on every run, a test checks each rule,
  and Claude Code spends its judgment only where the values leave a choice.\
  Over: Claude Code writing the code from the design read alone, as the same value could then
  give other code on another run, and no test would see a rule broken.
- A value that a target can't write, such as a gradient that CSS has no form for, goes as an image
  that Figma draws of its layer, at the mapping's ask. [P1.1]\
  Intent: the form keeps every value whatever a target can write, and each target asks for a
  picture only of what it can't.
- A target is a mapping and a guide of the same name, and the server finds the mapping by that
  name. [P5.2]\
  Intent: a new target adds its mapping and its guide, and changes no other part.
- The plugin main makes a change only where every value that the look rests on stays, such as a
  variable tied in place of a color of the same value, and refuses it otherwise, naming the value.
  [P4.1]\
  Intent: a change can't alter the look, and a refusal names what would have changed.\
  Over: changes checked by images alone, as an image shows that a frame differs but not which
  change made it differ.
- The plugin main closes each step of the organizing as one step of Figma's undo. [P4.4]\
  Intent: the designer takes back any step with the undo they know.
- The look check compares the images of each frame before and after a step, pixel by pixel, and
  names each frame that differs. [P4.2]\
  Intent: the sameness of the look rests on Figma's own drawing, the same on every run.\
  Over: comparing a screenshot of the built page with an image from Figma, as it can't show which
  value is off.
- The plugin UI sends to the server by HTTP, and takes the server's replies and asks as events
  over one stream, as spot's page does. [S1]\
  Intent: spot's server and its tests serve again.
- The mod makes the key, 128 random bits, keeps it in Utsushi's data folder, and gives it to the
  server at each start, and the plugin keeps it in Figma's storage for the plugin. [P3.2]\
  Intent: the designer links the plugin once, and each new session connects with no step of
  theirs.
- The server lets in only a request that carries the key and names the server's own host and
  port. [P3.2]\
  Intent: no page open in a browser on the same computer, nor any other program, puts words into
  the session or reads the file.\
  Over: no key, as any page in a browser can send a request to a port on the computer.
- The mod reaches the server over a Unix socket that only the designer's user can open, as spot's
  mod does. [P3.1]\
  Intent: the side that submits prompts to the session stays off the network.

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
  PM->>PU: tells the layers selected, at each change of the selection (Layer) [S1]
  D->>PU: types a message, with layers selected in Figma (Message, Layer) [S1]
  PU->>SV: sends the message under the key (Message, Key) [P3.2]
  alt the key isn't the one that the mod made
    SV-->>PU: refuses it [P3.2]
    PU->>D: asks for the key that /utsushi:up gave (Key) [P3.2]
  else
    SV-->>PU: takes it [S1]
    MD->>SV: pulls the next message (Message) [P2.3]
    opt Claude Code is busy with a turn
      Note over MD: the message waits until the turn ends [P2.3]
    end
    MD->>CC: submits the message as a prompt, naming the selected layers (Message, Layer) [P2.2]
    opt Claude Code reads the layers
      CC->>MD: calls the read tool for the layers (Layer) [P1.1]
      MD->>SV: asks a read of the layers (Layer) [P1.1]
      alt no plugin is connected
        SV-->>MD: refuses, as no plugin is open [S1]
        MD-->>CC: the refusal, which asks the designer to open the plugin [S1]
      else
        SV->>PU: asks a capture of the layers (Layer) [P1.1]
        PU->>PM: asks the capture (Layer) [P1.1]
        alt no such layer is in the file any longer
          PM-->>PU: refuses, naming the layers it can't find (Layer) [P1.3]
          PU->>SV: answers with the refusal [P1.3]
          SV-->>MD: the refusal [P1.3]
          MD-->>CC: the refusal [P1.3]
        else
          PM-->>PU: Figma's values of the layers and of what they use, and an image of each layer whose look no value tells (Capture, Image) [P1.1]
          PU->>SV: answers with them (Capture, Image) [P1.1]
          SV->>DR: has it read the capture (Capture) [P1.2]
          DR-->>SV: the layers' tokens, raw values, components, images, and unread values (Design read) [P1.2, P1.3, P1.4]
          SV-->>MD: the read, with the images kept in the work folder (Design read, Image) [P1.1]
          MD-->>CC: the read, or the path of its file in the work folder where it's larger than one tool result takes (Design read) [P1.1]
        end
      end
    end
    CC->>MD: ends the turn with its reply (Message) [P2.2]
    MD->>SV: posts the reply (Message) [P2.2]
    SV->>PU: sends the reply (Message) [P2.2]
    PU->>D: shows the reply under the message (Message) [P2.2]
  end
```

Strategies:

- Each message names the layers selected as the designer sent it, and the read tool reads those,
  or the layers selected at the call where no message names any. [S1]\
  Intent: Claude Code answers about the part that the designer pointed at, even where they select
  another while it works.
- The plugin captures the layers when Claude Code asks for them. [P1.1]\
  Intent: Claude Code reads the file as it stands, and nothing goes that no one asked for.\
  Over: the plugin sending each selection as it changes, as a large frame would then go at each
  click.
- The next message goes to the session only once the turn of the one before ends, and the reply
  is the text that ends the turn. [P2.3]\
  Intent: each message gets a reply of its own.\
  Over: submitting each message as it comes, as Claude Code merges prompts queued together into
  one turn, as spot found.
- A read larger than one tool result takes goes to a file in the work folder, and the tool gives
  its path. [P1.1]\
  Intent: Claude Code gets every value, however large the read.

#### S2: the file organized with its look kept

```mermaid
sequenceDiagram
  actor D as designer
  participant PU as Plugin UI
  participant PM as Plugin main
  participant SV as Server
  participant LC as Look check
  participant MD as Mod
  participant CC as Claude Code session
  participant OG as Organizing guide
  D->>PU: asks Claude Code to organize the file, which reaches the session as in S1 (Message) [S2]
  CC->>OG: follows the guide [P4.3]
  CC->>MD: calls the read tool for each frame of the page, which reads as in S1 (Layer) [P1.1]
  MD-->>CC: the reads (Design read) [P1.1]
  opt the file can't tell which frames show one page at other widths
    CC->>MD: ends the turn with the question, which reaches the designer as in S1 (Message) [P4.5]
    D->>PU: answers, which reaches the session as in S1 (Message) [P4.5]
  end
  CC->>MD: calls the image tool for each frame, before any step (Layer) [P4.2]
  MD->>SV: asks the images (Layer) [P4.2]
  SV->>PU: asks the images (Layer) [P4.2]
  PU->>PM: asks the images (Layer) [P4.2]
  PM-->>PU: an image of each frame, drawn by Figma (Image) [P4.2]
  PU->>SV: answers with them, which the server keeps as the images before (Image) [P4.2]
  loop each step: variables, then styles, then components [P4.3]
    CC->>MD: calls the change tool with the step's changes, endings of widths and themes among them (Change) [P4.5]
    MD->>SV: asks the changes (Change) [P4.1]
    SV->>PU: asks the changes (Change) [P4.1]
    PU->>PM: asks the changes (Change) [P4.1]
    alt a change would alter a value that the look rests on
      PM-->>PU: refuses the step, naming the change and the value (Change) [P4.1]
    else
      PM->>PM: makes the changes as one step of Figma's undo [P4.4]
      PM-->>PU: done (Change) [P4.1]
    end
    PU->>SV: answers (Change) [P4.1]
    SV-->>MD: the answer (Change) [P4.1]
    MD-->>CC: the answer (Change) [P4.1]
    CC->>MD: calls the look check for the frames (Layer) [P4.2]
    MD->>SV: asks the check (Layer) [P4.2]
    SV->>PU: asks the images after the step, drawn as before (Layer, Image) [P4.2]
    PU->>SV: answers with them (Image) [P4.2]
    SV->>LC: has it compare each frame's images before and after (Image) [P4.2]
    alt a frame differs
      LC-->>SV: the frames that differ (Layer) [P4.2]
      SV-->>MD: the frames that differ (Layer) [P4.2]
      MD-->>CC: the frames that differ (Layer) [P4.2]
      CC->>MD: calls the change tool with the step reversed, which goes as above (Change) [P4.2]
    else no frame differs
      LC-->>SV: none differs, and the images after become the images before [P4.2]
      SV-->>MD: none differs [P4.2]
      MD-->>CC: none differs [P4.2]
    end
  end
  CC->>MD: ends the turn with what it organized, which reaches the designer as in S1 (Message) [S2]
```

Strategies:

- Variables come first, then styles, then components, each step checked by the look check before
  the next. [P4.3]\
  Intent: each step stands on the one before, and the first step goes on where a font is missing,
  as variables need no font loaded.
- Claude Code reverses a step whose frames differ before it takes the next. [P4.2]\
  Intent: the file never keeps a look that the designer didn't draw.
- A frame without Auto Layout stays as it is, and goes with its positions. [P4.5, P1.1]\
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
  participant MD as Mod
  participant CC as Claude Code session
  participant TG as Target guide
  D->>PU: asks Claude Code to build the selected design, which reaches the session as in S1 (Message, Layer) [S3]
  CC->>TG: follows the guide of the target that the project's code uses (Target) [P5.2]
  CC->>MD: calls the code tool for the layers and the target (Layer, Target) [P1.5]
  MD->>SV: asks the code (Layer, Target) [P1.5]
  alt no mapping has the target's name
    SV-->>MD: refuses, naming the targets there are (Target) [P5.2]
    MD-->>CC: the refusal (Target) [P5.2]
  else
    SV->>PU: asks a capture, which goes as in S1 (Layer) [P1.1]
    PU->>SV: answers (Capture, Image) [P1.1]
    SV->>DR: has it read the capture (Capture) [P5.1]
    DR-->>SV: the read (Design read) [P5.1]
    SV->>TM: has it map the read (Design read) [P1.5]
    TM-->>SV: the code, and each layer whose look the target can't write (Mapped code, Layer) [P1.1]
    opt the target can't write a layer's look
      SV->>PU: asks an image of each such layer (Layer) [P1.1]
      PU->>PM: asks the images (Layer) [P1.1]
      PM-->>PU: an image of each, drawn by Figma (Image) [P1.1]
      PU->>SV: answers with them, which the server keeps in the work folder (Image) [P1.1]
    end
    SV-->>MD: the code and the read (Mapped code, Design read) [P1.5]
    MD-->>CC: the code and the read (Mapped code, Design read) [P1.5]
    opt the code needs a value that the file doesn't hold, such as where a width starts
      CC->>MD: ends the turn with the question, which reaches the designer as in S1 (Message) [P1.6]
      D->>PU: answers, which reaches the session as in S1 (Message) [P1.6]
      CC->>MD: calls the change tool to keep the answer in the file, which goes as in S2 (Change) [P1.6]
    end
    Note over CC: fits the code into the project's files, names, and elements, and copies each image it names into the project [P1.5]
  end
  CC->>MD: ends the turn with what it built, which reaches the designer as in S1 (Message) [S3]
```

Strategies:

- Claude Code takes each value as the mapped code gives it, and chooses only what the values leave
  open, such as which element a layer is, and the file and the names that the project would give
  it. [P1.5]\
  Intent: the code looks as the design does, and reads as the project's own code.
- The work folder lies at the top of the project's repository and tells Git itself to ignore all
  that it holds, and Claude Code copies each image that the code uses to where the project keeps
  its pictures. [P3.1]\
  Intent: the project gets only what its code uses, and the designer's repository changes nowhere
  but where the code goes.\
  Over: a line in the list of files that the project tells Git to ignore, as it changes the
  designer's repository.

#### S4: Claude Code brought into Figma

```mermaid
sequenceDiagram
  actor D as designer
  participant CC as Claude Code session
  participant UP as /utsushi:up
  participant MD as Mod
  participant SV as Server
  participant PU as Plugin UI
  D->>CC: types /utsushi:up [S4]
  CC->>UP: follows the skill [S4]
  CC->>MD: calls the start tool [S4]
  MD->>SV: starts it, with the key from Utsushi's data folder, made at the first start (Key) [P3.2]
  alt another program uses the port that the plugin's manifest names
    SV-->>MD: fails, naming the port [S4]
    MD-->>CC: the failure, which asks the designer to free the port [S4]
  else
    SV-->>MD: ready [S4]
    MD-->>CC: the key, and the step that opens the plugin (Key) [P3.2]
    CC->>D: tells the key, and to open the plugin [S4]
    D->>PU: opens the plugin in Figma [S4]
    PU->>SV: connects with the key it keeps (Key) [P3.2]
    alt the plugin keeps no key, or the server refuses it
      SV-->>PU: refuses [P3.2]
      PU->>D: asks for the key [P3.2]
      D->>PU: pastes the key that /utsushi:up gave (Key) [P3.2]
      PU->>SV: connects with that key (Key) [P3.2]
    end
    SV-->>PU: takes the connection, with the messages of this run so far (Message) [S1]
  end
```

Strategies:

- The plugin goes only by import from its manifest in the Figma desktop app. [S4, P2.1]\
  Intent: the designer runs the plugin on the free plan, with no listing to wait for.\
  Over: a listing in Figma Community, as Figma's review rejects a plugin that gives AI access to
  files outside Figma's own MCP server. Over a private plugin too, as it needs the Organization
  plan.
- The server listens on the loopback address, on the one port that the plugin's manifest names.
  [P3.1, S4]\
  Intent: only the designer's computer reaches the server, and the plugin reaches it with no
  setting.\
  Over: a free port, as the manifest names each port that the plugin may reach.

#### S5: a target added

```mermaid
sequenceDiagram
  actor M as maintainer
  participant TG as Target guide
  participant TM as Target mapping
  participant CC as Claude Code session
  participant MD as Mod
  participant SV as Server
  participant DR as Design reader
  M->>TM: adds a mapping under the target's name, tested on design reads (Target, Design read) [P5.2]
  M->>TG: adds a guide under the same name (Target) [P5.2]
  CC->>TG: follows the new guide (Target) [P5.2]
  CC->>MD: calls the code tool for the layers and the new target (Layer, Target) [P5.2]
  MD->>SV: asks the code, which captures as in S1 (Layer, Target) [P5.2]
  SV->>DR: has it read the capture, as for every target (Capture) [P5.1]
  DR-->>SV: the read (Design read) [P5.1]
  SV->>TM: finds the mapping by the target's name, and has it map the read (Design read) [P5.2]
  TM-->>SV: the code (Mapped code) [P5.2]
  SV-->>MD: the code and the read (Mapped code, Design read) [P5.2]
  MD-->>CC: the code and the read (Mapped code, Design read) [P5.2]
```

Strategies:

- A mapping's unit tests take design reads as their input. [P5.2]\
  Intent: the maintainer builds and tests a target with no Figma file at hand.

### Deployment

![Utsushi's deployment](images/deployment.svg)

The designer installs Utsushi in Claude Code from this repository's marketplace, builds the
plugin and imports its manifest in the Figma desktop app once, and then, in each Claude Code
session, types `/utsushi:up` and opens the plugin in Figma.

Strategies:

- The plugin's build stays out of the repository, and the designer builds it from its source
  before importing it. [S4]\
  Intent: the repository holds each change once, in the source.
- The server runs on Bun. [S1]\
  Intent: spot's server, its checks, and its tests serve again.

### Directory structure

```text
.claude-plugin/marketplace.json  makes this repository a marketplace that Claude Code installs Utsushi from
plugins/utsushi/                 what Claude Code installs for the designer, as it stands
├── .claude-plugin/plugin.json
├── hooks/                       the mod
├── server/                      the server on Bun
│   ├── design/                  the design reader
│   ├── look/                    the look check
│   └── targets/<target>/        the mapping of each target, such as html-css
└── skills/
    ├── up/                      /utsushi:up
    ├── organize/                the organizing guide
    └── <target>/                the guide of each target, by its mapping's name
figma/                           the source of the Figma plugin that the designer imports
├── manifest.json
├── src/main/                    the plugin main
├── src/ui/                      the plugin UI, in layers as spot's page
└── dist/                        the build, which Git ignores
tests/unit/                      the unit tests, in a folder for each part, such as server/ or figma/
docs/                            the documents for the designers and the maintainers
```

Strategies:

- One repository holds the Claude Code plugin and the Figma plugin. [S1]\
  Intent: the protocol between the plugin and the server changes in one place.\
  Over: a repository for the Figma plugin, as Figma sets no rule on where its manifest lies.
- The tests lie outside `plugins/utsushi/`. [S5]\
  Intent: Claude Code copies only the plugin's folder to the designer's computer, so no test
  reaches it.

## Test strategy

| Check | Test target | Kind | When | Exit criteria or measure |
|---|---|---|---|---|
| Lint | Parts | Quality | During the work | 0 findings. |
| Static analysis | Parts | Quality | During the work | 0 findings of mismatched types, import cycles, code that nothing uses, or copied code. |
| Complexity analysis | Parts | Quality | During the work | A cognitive complexity of 15 at most for each function. |
| Unit testing | Parts | Quality | During the work | Every case passes. |
| Code coverage | Parts | Quality | During the work | 100% statement (C0) and branch (C1) coverage. |
| Security testing | Architecture | Quality | During the work | Each request without the key, or naming a host or a port other than the server's own, is refused. |
| Contract testing | Architecture | Quality | Apart from the work | For each recorded step, Claude Code's engine and Figma's Plugin API give the same result as their doubles. |
| Scenario testing | Product | Quality | At stages | The user's E2E run in the Figma desktop app, with the plugin imported from its manifest, reaches its result with no stop that a fault caused. |
| Installation testing | Product | Quality | At stages | The documented steps install Utsushi in Claude Code and import the plugin in the Figma desktop app on a fresh system. |
| Conformance and compliance testing | Product | Quality | During the work | Claude Code's check of every manifest, and of the mod's types, finds 0 faults. |
