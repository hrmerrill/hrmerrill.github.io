// Self-check for index.html's logic: `node alpha1/test.mjs`
import assert from "node:assert";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const html = readFileSync(new URL("index.html", import.meta.url), "utf8");
const els = {}, body = { slow: false, classList: { toggle: (_, v) => (body.slow = v) } };
let t = 0, vibrations = 0;
const ctx = vm.createContext({
  document: { body, getElementById: (id) => (els[id] ??= {}), addEventListener() {} },
  navigator: { vibrate: () => vibrations++ },
  setInterval() {},
  setTimeout: (f) => setTimeout(f, 0),
  Date: { now: () => t },
});
vm.runInContext(html.match(/<script>([\s\S]*)<\/script>/)[1], ctx);
const run = (code) => vm.runInContext(code, ctx);

// Heart Rate Measurement parsing: 16-bit HR + energy expended + RR, and 8-bit HR + 2 RR.
const pkt = (b) => ({ target: { value: new DataView(Uint8Array.from(b).buffer) } });
ctx.onMeasurement(pkt([0x19, 44, 1, 7, 0, 0, 2]));
assert.deepEqual([run("hr"), run("beats.length"), run("beats[0][1]")], [300, 1, 0.5]);
ctx.onMeasurement(pkt([0x10, 150, 0, 2, 0, 2]));
assert.deepEqual([run("hr"), run("beats.length")], [150, 3]);

// White noise -> alpha1 ~ 0.5 (short-scale DFA reads ~0.58; Brownian would be ~1.5).
const noise = Array.from({ length: 4000 }, () => 1 + (Math.random() - 0.5) * 0.1);
assert(Math.abs(ctx.dfaA1(noise) - 0.5) < 0.15);

// Missed-beat correction: 2x interval split, ~1.6x dropped.
const c = ctx.clean([...Array(10).fill(0.5), 1.0, ...Array(9).fill(0.5), 0.8, ...Array(9).fill(0.5)]);
assert(c.kept.length === 30 && c.kept.every((v) => v === 0.5));
assert(Math.abs(c.corrected - 1 / 30) < 1e-12 && Math.abs(c.dropped - 1 / 30) < 1e-12);

// Cue timing, with alpha1 and artifact rate stubbed.
for (let i = 0; i < 300; i++) ctx.onMeasurement(pkt([0x10, 120, 0, 2]));  // 150 s of beats
run("connected = true; since = 0; hist = []; slowdowns = 0");
let a1 = 0.9, art = 0;
run("dfaA1 = () => globalThis.A1; clean = (rr) => ({ kept: rr, corrected: 0, dropped: globalThis.ART })");
const step = () => { t += 5000; ctx.A1 = a1; ctx.ART = art; run("lastRR = Date.now(); update()"); };
const slowdowns = () => run("slowdowns");

for (let i = 0; i < 120; i++) step();  // 10 min above VT1
assert.equal(slowdowns(), 0);
a1 = 0.6;
for (let i = 0; i < 30; i++) step();  // 30 of 60 low: median still at the boundary
assert.equal(slowdowns(), 0);
step();  // 31st low value -> median < 0.75
assert.deepEqual([slowdowns(), body.slow, vibrations], [1, true, 1]);
for (let i = 0; i < 23; i++) step();  // hold: mixed-pace windows ignored
assert(body.slow && slowdowns() === 1);
step();
assert(!body.slow);
for (let i = 0; i < 59; i++) step();  // fresh 5-min median needs a full window
assert.equal(slowdowns(), 1);
step();
assert.equal(slowdowns(), 2);
art = 0.05;  // artifact-heavy readings never trigger a cue
for (let i = 0; i < 200; i++) step();
assert.equal(slowdowns(), 2);
console.log("ok");

// Raw RR log for the CSV download.
assert.equal(run("log[0]").split(",").slice(1).join(), "300,0.5");

// Auto-reconnect: retries until the strap is back, marks the gap in the CSV log.
const ch = { addEventListener() {}, startNotifications: async () => {} };
run(`connected = true; dev = { name: "HRM", gatt: { connect: async () => { if (globalThis.fail-- > 0) throw Error("x");
  return { getPrimaryService: async () => ({ getCharacteristic: async () => globalThis.ch }) }; } } }`);
Object.assign(ctx, { fail: 1, ch });
const n = run("log.length");
await ctx.reconnect();
assert.deepEqual([run("connected"), run("drops"), run("log.length"), run("log.at(-1)").endsWith(",,")], [true, 1, n + 1, true]);

// Silent link: watchdog reconnects after STALL_MS; short gap keeps the window, long gap resets it.
const disc = () => run("dev.gatt.disconnect = () => {}");
disc(); run("beats = [[1, 0.5]]; lastRR = Date.now()"); t += 10000;
await ctx.reconnect(); run("connected = true");
assert.equal(run("beats.length"), 1);
run("lastRR = Date.now()"); t += 16000; disc();
const d0 = run("drops");
run("update()"); await new Promise((r) => setTimeout(r, 10));
assert.deepEqual([run("drops"), run("connected"), run("beats.length")], [d0 + 1, true, 0]);
