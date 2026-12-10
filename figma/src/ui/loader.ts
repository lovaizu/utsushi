// What the plugin's window does as it opens, as figma/build.ts writes this script into ui.html:
// whether it goes to the plugin UI, which the server serves at the address that the manifest names,
// or tells the designer how to start Utsushi, where no server answers there.
import { ADDRESS } from "../../../plugins/utsushi/protocol";

// What the window tells the designer where no server answers.
const NO_SERVER =
  "Utsushi's server doesn't answer. Run /utsushi:up in Claude Code in your project, then open this plugin again.";

async function load(): Promise<void> {
  try {
    // The window's page has no origin, so the server's answer stays unread; that it came is enough.
    await fetch(`${ADDRESS}/`, { mode: "no-cors" });
  } catch {
    document.body.textContent = NO_SERVER;
    return;
  }
  location.replace(`${ADDRESS}/`);
}

void load();
