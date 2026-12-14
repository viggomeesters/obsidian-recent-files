// Remakes docs/images/ from a running Obsidian test vault. See docs/screenshots.md.
//
//   node scripts/screenshots.mjs <remote debugging port>
//
// Obsidian must run with --remote-debugging-port=<port>, with this plugin enabled and a few
// made-up notes already opened, so the list has rows. The script only shows the view, switches
// between the default dark and light theme and puts the theme back; it changes no notes.
import { writeFileSync } from "node:fs";

const port = process.argv[2];
if (!port) {
	console.error("usage: node scripts/screenshots.mjs <remote debugging port>");
	process.exit(1);
}
const out = new URL("../docs/images/", import.meta.url);
const targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
const page = targets.find((t) => t.type === "page" && t.url.startsWith("app://obsidian.md"));
if (!page) throw new Error("no Obsidian window on that port");
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((resolve) => (ws.onopen = resolve));
let id = 0;
const send = (method, params = {}) =>
	new Promise((resolve, reject) => {
		const my = ++id;
		const on = (message) => {
			const data = JSON.parse(message.data);
			if (data.id !== my) return;
			ws.removeEventListener("message", on);
			if (data.error) reject(new Error(data.error.message));
			else resolve(data.result);
		};
		ws.addEventListener("message", on);
		ws.send(JSON.stringify({ id: my, method, params }));
	});
const run = async (expression) => {
	const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
	if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? "eval failed");
	return r.result.value;
};

await send("Emulation.setDeviceMetricsOverride", { width: 1100, height: 620, deviceScaleFactor: 2, mobile: false });
const before = await run(`(async () => {
	const leaf = app.workspace.getLeavesOfType("recently-opened")[0];
	if (!leaf) throw new Error("the Recently Opened view is not open");
	app.workspace.leftSplit.expand();
	await app.workspace.revealLeaf(leaf);
	if (!leaf.view.contentEl.querySelector(".recently-opened-row")) throw new Error("the list is empty: open a few notes first");
	return app.vault.getConfig("theme");
})()`);
try {
	for (const [file, theme] of [["panel-dark.png", "obsidian"], ["panel-light.png", "moonstone"]]) {
		await run(`(async () => { app.changeTheme("${theme}"); await sleep(700); })()`);
		const shot = await send("Page.captureScreenshot", { format: "png", clip: { x: 0, y: 0, width: 760, height: 260, scale: 1 } });
		writeFileSync(new URL(file, out), Buffer.from(shot.data, "base64"));
		console.log(`wrote docs/images/${file}`);
	}
} finally {
	await run(`app.changeTheme(${JSON.stringify(before)})`);
	await send("Emulation.clearDeviceMetricsOverride");
	ws.close();
}
