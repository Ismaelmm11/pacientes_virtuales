// Controla Chrome sin ventana por el protocolo de depuración (sin dependencias).
// Uso: node cdp.mjs <escenario>   — las capturas van a ./shots/
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT = 9333;
const BASE = process.env.BASE ?? 'http://127.0.0.1:8000';
const OUT = join(import.meta.dirname, 'shots');
mkdirSync(OUT, { recursive: true });

const profile = join(tmpdir(), `cdp-profile-${Date.now()}`);
const chrome = spawn(CHROME, [
  '--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  '--no-first-run', '--hide-scrollbars', '--window-size=1400,1000',
], { stdio: 'ignore' });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function connect() {
  for (let i = 0; i < 50; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}/json/version`);
      return (await res.json()).webSocketDebuggerUrl;
    } catch { await sleep(200); }
  }
  throw new Error('Chrome no responde');
}

const ws = new WebSocket(await connect());
await new Promise((r) => ws.addEventListener('open', r, { once: true }));

let nextId = 1;
const pending = new Map();
const listeners = [];
ws.addEventListener('message', ({ data }) => {
  const msg = JSON.parse(data);
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id);
    pending.delete(msg.id);
    msg.error ? reject(new Error(msg.error.message)) : resolve(msg.result);
  } else if (msg.method) {
    listeners.forEach((l) => l(msg));
  }
});

function send(method, params = {}, sessionId) {
  const id = nextId++;
  ws.send(JSON.stringify({ id, method, params, sessionId }));
  return new Promise((resolve, reject) => pending.set(id, { resolve, reject }));
}

function waitFor(method, sessionId, timeout = 15000) {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error(`Timeout esperando ${method}`)), timeout);
    const l = (msg) => {
      if (msg.method === method && msg.sessionId === sessionId) {
        clearTimeout(t);
        listeners.splice(listeners.indexOf(l), 1);
        resolve(msg.params);
      }
    };
    listeners.push(l);
  });
}

const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
const page = {
  send: (m, p) => send(m, p, sessionId),
  async viewport(width, height, mobile = false) {
    await this.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile });
  },
  async scheme(value, reduced = 'no-preference') {
    await this.send('Emulation.setEmulatedMedia', { features: [
      { name: 'prefers-color-scheme', value },
      { name: 'prefers-reduced-motion', value: reduced },
    ] });
  },
  async goto(path) {
    const loaded = waitFor('Page.loadEventFired', sessionId);
    // Una URL completa (p. ej. un prototipo en :8123) se abre tal cual
    await this.send('Page.navigate', { url: /^https?:/.test(path) ? path : BASE + path });
    await loaded;
  },
  waitLoad: () => waitFor('Page.loadEventFired', sessionId),
  async eval(expression) {
    const r = await this.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
    return r.result.value;
  },
  async shot(name) {
    const { data } = await this.send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(OUT, `${name}.png`), Buffer.from(data, 'base64'));
  },
};
await page.send('Page.enable');
await page.send('Runtime.enable');

const errors = [];
listeners.push((msg) => {
  if (msg.method === 'Runtime.exceptionThrown') errors.push(msg.params.exceptionDetails.exception?.description);
  if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') errors.push(msg.params.args.map((a) => a.value).join(' '));
  // Avisos del navegador ("¿salir sin guardar?", alert, confirm): se aceptan
  // y se apuntan, para que una navegación no se quede esperando
  if (msg.method === 'Page.javascriptDialogOpening') {
    console.log(`  [aviso ${msg.params.type}] ${msg.params.message}`);
    page.send('Page.handleJavaScriptDialog', { accept: true });
  }
});

try {
  const scenario = await import(`./scenario-${process.argv[2]}.mjs`);
  await scenario.default(page, { sleep });
} finally {
  if (errors.length) console.log('ERRORES JS:\n' + errors.join('\n'));
  ws.close();
  chrome.kill();
  await sleep(300);
  try { rmSync(profile, { recursive: true, force: true }); } catch { /* perfil temporal */ }
}
