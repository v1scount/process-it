import { BrowserWindow as e, app as t, net as n, protocol as r, session as i } from "electron";
import { fileURLToPath as a, pathToFileURL as o } from "node:url";
import s from "node:path";
//#region electron/main.js
var c = s.dirname(a(import.meta.url)), l = s.join(c, ".."), u = s.join(l, "dist");
process.env.VITE_PUBLIC = process.env.VITE_DEV_SERVER_URL ? s.join(l, "public") : u, r.registerSchemesAsPrivileged([{
	scheme: "app",
	privileges: {
		secure: !0,
		standard: !0,
		supportFetchAPI: !0,
		corsEnabled: !0,
		allowServiceWorkers: !0,
		bypassCSP: !1
	}
}]);
var d;
function f() {
	d = new e({
		width: 1280,
		height: 800,
		minWidth: 900,
		minHeight: 600,
		webPreferences: {
			preload: s.join(c, "preload.js"),
			contextIsolation: !0,
			nodeIntegration: !1,
			enableBlinkFeatures: "SharedArrayBuffer"
		}
	}), i.defaultSession.protocol.handle("app", async (e) => {
		let t = new URL(e.url).pathname;
		(t === "/" || t === "") && (t = "/index.html");
		let r = s.join(u, t), i = await n.fetch(o(r).toString()), a = new Headers(i.headers);
		return a.set("Cross-Origin-Opener-Policy", "same-origin"), a.set("Cross-Origin-Embedder-Policy", "require-corp"), new Response(i.body, {
			status: i.status,
			headers: a
		});
	}), i.defaultSession.webRequest.onHeadersReceived((e, t) => {
		t({ responseHeaders: {
			...e.responseHeaders,
			"Cross-Origin-Opener-Policy": ["same-origin"],
			"Cross-Origin-Embedder-Policy": ["require-corp"]
		} });
	}), process.env.VITE_DEV_SERVER_URL ? (d.loadURL(process.env.VITE_DEV_SERVER_URL), d.webContents.openDevTools()) : d.loadURL("app://dist/index.html");
}
t.whenReady().then(() => {
	f(), t.on("activate", () => {
		e.getAllWindows().length === 0 && f();
	});
}), t.on("window-all-closed", () => {
	process.platform !== "darwin" && (t.quit(), d = null);
});
//#endregion
