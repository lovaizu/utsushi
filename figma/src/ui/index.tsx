// The page that the server serves in the plugin's window, as figma/build.ts bundles it: the plugin UI
// shown in the page's body, and its connection to the server, made as the page opens.
import { render } from "@solidjs/web";
import App from "./App";
import { connect } from "./state/conversation";

render(() => <App />, document.body);
void connect();
