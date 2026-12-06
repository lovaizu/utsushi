// The only part of Utsushi that reaches into the Figma file: what the plugin captures of it, which
// images it has Figma draw, and how it makes the changes it's given, keeping the key.

// TODO(rn@ccpm): the build that bundles this module into plugins/utsushi/figma/code.js, beside a
// copy of figma/manifest.json, which names it as the plugin's main.
// TODO(rn@ccpm): show the page of src/ui/loader.html in the plugin's window, and answer its asks of
// the key, the file the plugin is open in, and the plugin main's version of the protocol.
// TODO(rn@ccpm): capture Figma's values of the layers that an ask names, or refuse, naming each
// layer it can't find.
