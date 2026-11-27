import assert from "node:assert/strict";
import { spawn } from "node:child_process";

import { mkdtempSync, readFileSync, existsSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import WebSocket from "ws";
import { basePath } from "../site.config.mjs";

const artifacts = mkdtempSync(join(tmpdir(), "gatefive-visual-"));
const origin = process.env.REVIEW_ORIGIN || "http://127.0.0.1:5555";
const chrome = spawn(process.env.CHROME_BIN ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", ["--headless=new", "--disable-gpu", "--no-first-run", "--no-default-browser-check", "--disable-background-networking", "--remote-debugging-port=0", `--user-data-dir=${join(artifacts, "profile")}`, "about:blank"], { stdio: ["ignore", "ignore", "inherit"] });
let socket;
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
try {
  const portFile = join(artifacts, "profile", "DevToolsActivePort");
  for (let i = 0; i < 600 && chrome.exitCode === null && !existsSync(portFile); i++) await pause(100);
  assert.ok(existsSync(portFile), "Chrome debugging endpoint started");
  const port = readFileSync(portFile, "utf8").split("\n")[0];
  const pages = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  socket = new WebSocket(pages.find((page) => page.type === "page").webSocketDebuggerUrl);
  await new Promise((resolve) => socket.once("open", resolve));
  let sequence = 0;
  const pending = new Map();
  const errors = [];
  const requests = new Set();
  socket.on("message", (bytes) => {
    const message = JSON.parse(bytes.toString());
    if (message.id) { const callbacks = pending.get(message.id); pending.delete(message.id); if (message.error) callbacks?.reject(message.error); else callbacks?.resolve(message.result); }
    if (message.method === "Runtime.exceptionThrown") errors.push(message.params.exceptionDetails.exception?.description ?? message.params.exceptionDetails.text);
    if (message.method === "Runtime.consoleAPICalled" && message.params.type === "error") errors.push(message.params.args.map((item) => item.value ?? item.description).join(" "));
    if (message.method === "Network.requestWillBeSent") requests.add(message.params.request.url);
  });
  const send = (method, params = {}) => new Promise((resolve, reject) => { const id = ++sequence; pending.set(id, { resolve, reject }); socket.send(JSON.stringify({ id, method, params })); });
  const evaluate = async (expression) => {
    const result = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.text);
    return result.result.value;
  };
  const navigate = async (path) => { await send("Page.navigate", { url: `${origin}${basePath}${path}` }); await pause(1200); };
  const gateLayout = () => evaluate(`(()=>{const flow=document.querySelector('main .nacci-flow');const blocks=flow?Array.from(flow.children).slice(0,2):[];const box=flow?.getBoundingClientRect();const parts=blocks.map(node=>{const rect=node.getBoundingClientRect();return {left:rect.left,right:rect.right,top:rect.top,bottom:rect.bottom,width:rect.width};});return {flow:box?{left:box.left,right:box.right,width:box.width}:null,parts,overflow:document.documentElement.scrollWidth>window.innerWidth};})()`);
  const assertHorizontalGate = async (label) => {
    const layout = await gateLayout();
    assert.equal(layout.parts.length, 2, `${label}: two composition regions`);
    assert.ok(Math.abs(layout.parts[0].left - layout.flow.left) < 2, `${label}: artwork starts at container edge`);
    assert.ok(Math.abs(layout.parts[1].right - layout.flow.right) < 2, `${label}: controls reach container edge`);
    assert.ok(Math.abs(layout.parts[0].top - layout.parts[1].top) < 3, `${label}: desktop regions share a row`);
    assert.equal(layout.overflow, false, `${label}: no horizontal overflow`);
  };
  const assertStackedGate = async (label) => {
    const layout = await gateLayout();
    assert.equal(layout.parts.length, 2, `${label}: two composition regions`);
    for (const region of layout.parts) assert.ok(Math.abs(region.width - layout.flow.width) < 2, `${label}: region uses full width`);
    assert.ok(layout.parts[1].top >= layout.parts[0].bottom, `${label}: controls follow artwork without overlap`);
    assert.equal(layout.overflow, false, `${label}: no horizontal overflow`);
  };
  await send("Runtime.enable");
  await send("Page.enable");
  await send("Network.enable");
  await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
  await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await navigate("/about/");
  assert.equal(await evaluate("document.querySelectorAll('main ol li').length"), 5);
  assert.ok(await evaluate("document.documentElement.scrollWidth <= window.innerWidth"), "No mobile horizontal overflow");
  writeFileSync(join(artifacts, "about-mobile.png"), Buffer.from((await send("Page.captureScreenshot", { captureBeyondViewport: false })).data, "base64"));
  await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
  await navigate("/gate-five/");
  assert.ok(await evaluate("document.body.textContent.includes('How the crossing works')"), "Opening explains the experience");
  assert.ok(await evaluate("document.body.textContent.includes('This is a reflective interactive artwork, not a test.')"), "Opening states its purpose");
  writeFileSync(join(artifacts, "opening-desktop.png"), Buffer.from((await send("Page.captureScreenshot", { captureBeyondViewport: false })).data, "base64"));
  await evaluate("Array.from(document.querySelectorAll('button')).find(b=>b.textContent==='Enter Gate One').click()");
  await pause(100);
  for (let gate = 1; gate <= 5; gate++) {
    if (gate === 1) await assertHorizontalGate("Gate One desktop");
    if (gate === 2) {
      await assertHorizontalGate("Gate Two desktop");
      writeFileSync(join(artifacts, "gate-two-desktop.png"), Buffer.from((await send("Page.captureScreenshot", { captureBeyondViewport: false })).data, "base64"));
    }
    if (gate === 3) {
      await send("Emulation.setDeviceMetricsOverride", { width: 900, height: 1100, deviceScaleFactor: 1, mobile: false });
      await pause(100);
      await assertStackedGate("Gate Three tablet");
      writeFileSync(join(artifacts, "gate-three-tablet.png"), Buffer.from((await send("Page.captureScreenshot", { captureBeyondViewport: false })).data, "base64"));
    }
    if (gate === 4) {
      await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
      await pause(100);
      await assertStackedGate("Gate Four mobile");
      writeFileSync(join(artifacts, "gate-four-mobile.png"), Buffer.from((await send("Page.captureScreenshot", { captureBeyondViewport: false })).data, "base64"));
    }
    if (gate === 5) {
      await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
      await pause(100);
      await assertHorizontalGate("Gate Five desktop");
    }
    await evaluate("document.querySelector('input[type=radio]').click()");
    await pause(100);
    await evaluate(`(()=>{const input=document.querySelector('textarea');Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(input,'Browser audit condition ${gate}.');input.dispatchEvent(new Event('input',{bubbles:true}));})()`);
    await pause(100);
    await evaluate("Array.from(document.querySelectorAll('button')).find(b=>/Continue|Reveal|Complete|See/.test(b.textContent)).click()");
    await pause(150);
  }
  assert.equal(await evaluate("document.querySelectorAll('main ol li').length"), 10, "All conditions visible after five gates");
  writeFileSync(join(artifacts, "reveal-desktop.png"), Buffer.from((await send("Page.captureScreenshot", { captureBeyondViewport: false })).data, "base64"));
  await evaluate("Array.from(document.querySelectorAll('button')).find(b=>b.textContent==='Begin again').click()");
  await pause(100);
  assert.equal(await evaluate("sessionStorage.getItem('gate-five-session')"), null);
  await navigate("/gate-five/?kiosk=true&debug=true");
  assert.equal(await evaluate("document.body.textContent.includes('Gate Five Observatory')"),false);
  await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await navigate("/the-other-shore/");
  assert.ok(await evaluate("document.body.textContent.includes('simulated interaction events only')"));
  assert.ok(await evaluate("document.documentElement.scrollWidth <= window.innerWidth"), "The Other Shore has no mobile horizontal overflow");
  await evaluate("Array.from(document.querySelectorAll('button')).find(b=>b.textContent==='Approach').click()");
  await pause(100);
  assert.ok(await evaluate("document.querySelector('canvas').getAttribute('aria-label').includes('1 simulated interaction events')"));
  writeFileSync(join(artifacts, "other-shore-mobile.png"), Buffer.from((await send("Page.captureScreenshot", { captureBeyondViewport: false })).data, "base64"));
  await navigate("/how-it-works/");
  assert.ok(await evaluate("document.body.textContent.includes('From question to structure.')"));
  assert.ok(await evaluate("document.documentElement.scrollWidth <= window.innerWidth"), "How It Works fits mobile");
  await navigate("/gallery/");
  assert.ok(await evaluate("/The collection (has not begun|is offline)/.test(document.body.textContent)"));
  assert.ok(await evaluate("document.documentElement.scrollWidth <= window.innerWidth"), "Gallery fits mobile");
  writeFileSync(join(artifacts,"gallery-mobile.png"),Buffer.from((await send("Page.captureScreenshot")).data,"base64"));
  await navigate("/relay/");
  assert.ok(await evaluate("document.body.textContent.includes('Credentials are required.')"));
  assert.ok(await evaluate("document.documentElement.scrollWidth <= window.innerWidth"), "Relay shell fits mobile");
  await navigate("/agents/");
  assert.ok(await evaluate("document.body.textContent.includes('External agent access is closed')"));
  assert.ok(await evaluate("document.documentElement.scrollWidth <= window.innerWidth"), "Agent protocol page fits mobile");
  await navigate("/observatory/");
  assert.ok(await evaluate("document.body.textContent.includes('Sign in with an invited operator account.')"));
  assert.ok(await evaluate("document.documentElement.scrollWidth <= window.innerWidth"), "Observatory login fits mobile");
  for (const width of [390,1440]) {
    await send("Emulation.setDeviceMetricsOverride", {width,height:900,deviceScaleFactor:1,mobile:width<500});
    await navigate("/");
    assert.ok(await evaluate("document.documentElement.scrollWidth <= window.innerWidth"));
    writeFileSync(join(artifacts,`home-${width}.png`),Buffer.from((await send("Page.captureScreenshot")).data,"base64"));
  }
  const externalRequests = [...requests].filter((url) => !url.startsWith(origin) && !url.startsWith("data:"));
  console.log(JSON.stringify({ artifacts, errors, externalRequests, checks: ["opening explanation", "mobile About layout", "full-width Gate Two desktop", "full-width Gate Three tablet", "full-width Gate Four mobile", "all five gates with notes", "all ten conditions", "reset storage", "kiosk/Observatory", "The Other Shore mobile interaction", "How It Works", "Gallery", "Relay shell", "agent protocol page", "Observatory login"] }, null, 2));
  assert.equal(externalRequests.length, 0, "No external application requests");
  assert.equal(errors.length, 0, "No meaningful browser console errors");
} finally {
  socket?.close();
  chrome.kill();
}
