// The one meeting point of the Claude Code session and the Figma plugin: which requests the server
// lets in, and to which plugin each ask of the session goes.

// TODO(rn@ccpm): listen on 127.0.0.1 at the port that figma/manifest.json names, and refuse the
// start where another session's server or another program holds that port, naming which.
// TODO(rn@ccpm): serve the plugin UI's page with no key, and let in each other request only where
// it carries the key and names the server's own host and port.
// TODO(rn@ccpm): take the designer's messages from the plugin UI and hand them to the mod over its
// Unix socket, one at a time, and send each reply that the mod posts back to the plugin UI.
// TODO(rn@ccpm): send each ask of a read to the plugin open in the file that the ask names, and
// refuse it where no plugin or more than one is open there, or where the plugin doesn't answer in
// time.
