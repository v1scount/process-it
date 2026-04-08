import { BrowserWindow as e, app as t, ipcMain as n, net as r, protocol as i, session as a } from "electron";
import { spawn as o } from "node:child_process";
import { createRequire as s } from "node:module";
import { randomBytes as c } from "node:crypto";
import { existsSync as l } from "node:fs";
import { mkdir as u, readFile as d, rm as f, writeFile as p } from "node:fs/promises";
import { tmpdir as m } from "node:os";
import { fileURLToPath as h, pathToFileURL as g } from "node:url";
import _ from "node:path";
//#region electron/main.js
var v = s(import.meta.url), y = _.dirname(h(import.meta.url));
function b() {
	let e = v("ffmpeg-static");
	if (typeof e != "string" || !e) return null;
	if (!(e.includes("app.asar") && !e.includes("app.asar.unpacked"))) return e;
	let t = e.replace(/app\.asar([/\\])/, "app.asar.unpacked$1");
	if (l(t)) return t;
	throw Error(`FFmpeg binary must live outside the asar archive. Expected file at:\n${t}\nAdd ffmpeg-static to electron-builder \`asarUnpack\` (see package.json).`);
}
var x = _.join(y, ".."), S = _.join(x, "dist");
process.env.VITE_PUBLIC = process.env.VITE_DEV_SERVER_URL ? _.join(x, "public") : S, i.registerSchemesAsPrivileged([{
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
var C;
function w() {
	for (let e of ["preload.mjs", "preload.js"]) {
		let t = _.join(y, e);
		if (l(t)) return t;
	}
	return console.error("[process-it] No preload script found beside main.js; window.electronAPI will be missing."), _.join(y, "preload.mjs");
}
function T() {
	C = new e({
		width: 1280,
		height: 800,
		minWidth: 900,
		minHeight: 600,
		webPreferences: {
			preload: w(),
			contextIsolation: !0,
			nodeIntegration: !1,
			enableBlinkFeatures: "SharedArrayBuffer"
		}
	}), a.defaultSession.protocol.handle("app", async (e) => {
		let t = new URL(e.url).pathname;
		(t === "/" || t === "") && (t = "/index.html");
		let n = _.join(S, t), i = await r.fetch(g(n).toString()), a = new Headers(i.headers);
		return a.set("Cross-Origin-Opener-Policy", "same-origin"), a.set("Cross-Origin-Embedder-Policy", "require-corp"), new Response(i.body, {
			status: i.status,
			headers: a
		});
	}), a.defaultSession.webRequest.onHeadersReceived((e, t) => {
		t({ responseHeaders: {
			...e.responseHeaders,
			"Cross-Origin-Opener-Policy": ["same-origin"],
			"Cross-Origin-Embedder-Policy": ["require-corp"]
		} });
	}), process.env.VITE_DEV_SERVER_URL ? (C.loadURL(process.env.VITE_DEV_SERVER_URL), C.webContents.openDevTools()) : C.loadURL("app://dist/index.html");
}
function E(e) {
	let t = e.match(/Duration:\s*(\d+):(\d+):(\d+\.?\d*)/);
	return t ? Number(t[1]) * 3600 + Number(t[2]) * 60 + parseFloat(t[3]) : null;
}
function D(e) {
	let t = e.match(/time=(\d+):(\d+):(\d+\.?\d*)/);
	return t ? Number(t[1]) * 3600 + Number(t[2]) * 60 + parseFloat(t[3]) : null;
}
n.handle("ffmpeg:convert", async (e, t) => {
	let { requestId: n, inputPath: r, inputBytes: i, inputExt: a, outputFormat: s, extraArgs: l } = t, h = b();
	if (!h) throw Error("ffmpeg-static binary path is not available");
	let g = c(8).toString("hex"), v = _.join(m(), `process-it-ff-${g}`);
	await u(v, { recursive: !0 });
	let y = r, x = _.join(v, `out.${s}`);
	try {
		if (!y) {
			if (!i || !(i instanceof Uint8Array)) throw Error("Native convert requires inputPath or inputBytes");
			y = _.join(v, `in.${a}`), await p(y, Buffer.from(i.buffer, i.byteOffset, i.byteLength));
		}
		let t = [
			"-nostdin",
			"-y",
			"-i",
			y,
			...l ?? [],
			x
		];
		return await new Promise((r, i) => {
			let a = o(h, t, {
				windowsHide: !0,
				stdio: [
					"ignore",
					"ignore",
					"pipe"
				]
			}), s = null, c = "", l = "";
			a.stderr?.setEncoding("utf8"), a.stderr?.on("data", (t) => {
				let r = String(t).replace(/\r/g, "\n");
				l = (l + r).slice(-8e3), c += r;
				let i = c.split("\n");
				c = i.pop() ?? "";
				for (let t of i) {
					if (s === null) {
						let e = E(t);
						e !== null && !Number.isNaN(e) && (s = e);
					}
					let r = D(t);
					if (r !== null && !Number.isNaN(r)) {
						let t = s !== null && s > 0 ? Math.min(1, r / s) : -1;
						e.sender.send("ffmpeg:progress", {
							requestId: n,
							ratio: t,
							time: r
						});
					}
				}
			}), a.on("error", i), a.on("close", (e) => {
				e === 0 ? r(void 0) : i(Error(l.trim() || `ffmpeg exited with code ${e}`));
			});
		}), { data: await d(x) };
	} finally {
		await f(v, {
			recursive: !0,
			force: !0
		}).catch(() => {});
	}
}), t.whenReady().then(() => {
	T(), t.on("activate", () => {
		e.getAllWindows().length === 0 && T();
	});
}), t.on("window-all-closed", () => {
	process.platform !== "darwin" && (t.quit(), C = null);
});
//#endregion
