// Shared password gate for NON-production deployments. Active only when env.DEV_USERS is set (the kit sets it on the
// Pages preview environment / the dev Worker only, so prod never asks). DEV_USERS = "user:password,user2:password2",
// DEV_GATE_KEY = HMAC key shared by all kit projects. Cookie bv_dev = <user>.<expiry>.<hmac(user.expiry)>.
export interface GateEnv {
  DEV_USERS?: string;
  DEV_GATE_KEY?: string;
}

const COOKIE = "bv_dev";
const MAX_AGE = 30 * 24 * 3600;
const enc = new TextEncoder();

export async function hmac(key: string, msg: string): Promise<string> {
  const k = await crypto.subtle.importKey("raw", enc.encode(key), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", k, enc.encode(msg)));
  return Array.from(sig, (b) => b.toString(16).padStart(2, "0")).join("");
}

// Constant-time string compare (length is not secret here).
function same(a: string, b: string): boolean {
  let d = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) d |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return d === 0;
}

function parseUsers(raw: string): Map<string, string> {
  const users = new Map<string, string>();
  for (const entry of raw.split(",")) {
    const i = entry.indexOf(":");
    if (i > 0) users.set(entry.slice(0, i), entry.slice(i + 1));
  }
  return users;
}

async function hasValidCookie(request: Request, key: string, users: Map<string, string>): Promise<boolean> {
  const raw = /(?:^|;\s*)bv_dev=([^;]+)/.exec(request.headers.get("Cookie") ?? "")?.[1];
  if (!raw) return false;
  const cut = raw.lastIndexOf(".");
  const body = raw.slice(0, cut);
  const cut2 = body.lastIndexOf(".");
  if (cut < 0 || cut2 < 0) return false;
  const user = body.slice(0, cut2);
  if (!users.has(user) || Number(body.slice(cut2 + 1)) < Date.now() / 1000) return false;
  return same(raw.slice(cut + 1), await hmac(key, body));
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

function loginPage(error: boolean): Response {
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Dev login</title>
<style>body{font:22px/1.4 system-ui,sans-serif;margin:0;display:grid;place-items:center;min-height:100vh;background:#fff8ee;color:#333}
form{width:min(92vw,420px);display:grid;gap:14px}input,button{font:inherit;padding:14px;border-radius:10px;border:2px solid #c9b79c}
button{background:#e8832a;color:#fff;border-color:#e8832a;font-weight:700}.e{color:#b00020}</style></head><body>
<form method="post"><h1>Dev site</h1>${error ? '<p class="e">Wrong username or password.</p>' : ""}
<input name="user" placeholder="Username" autocomplete="username" autocapitalize="none" required autofocus>
<input name="pass" type="password" placeholder="Password" autocomplete="current-password" required>
<button>Enter</button></form></body></html>`;
  return new Response(html, { status: 401, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
}

async function login(request: Request, key: string, users: Map<string, string>): Promise<Response> {
  if (request.method !== "POST") return loginPage(false);
  const form = await request.formData().catch(() => null);
  const user = String(form?.get("user") ?? "");
  const pass = String(form?.get("pass") ?? "");
  const want = users.get(user);
  if (want === undefined || !same(pass, want)) return loginPage(true);
  const url = new URL(request.url);
  const exp = Math.floor(Date.now() / 1000) + MAX_AGE;
  const body = `${user}.${exp}`;
  const domain = url.hostname.endsWith(".bonavulpes.com") ? "; Domain=.bonavulpes.com" : "";
  return new Response(null, {
    status: 303,
    headers: {
      Location: url.pathname + url.search,
      "Set-Cookie": `${COOKIE}=${esc(body)}.${await hmac(key, body)}${domain}; Path=/; Max-Age=${MAX_AGE}; Secure; HttpOnly; SameSite=Lax`,
    },
  });
}

// Wrap a handler: pass straight through when the gate is off, else require the cookie (or show/handle the login form).
export async function gated(request: Request, env: GateEnv, next: () => Promise<Response>): Promise<Response> {
  if (!env.DEV_USERS) return next();
  if (!env.DEV_GATE_KEY) return new Response("dev gate misconfigured", { status: 500 });
  if (new URL(request.url).pathname === "/robots.txt") return new Response("User-agent: *\nDisallow: /\n", { headers: { "Content-Type": "text/plain", "X-Robots-Tag": "noindex" } });
  const users = parseUsers(env.DEV_USERS);
  const res = (await hasValidCookie(request, env.DEV_GATE_KEY, users)) ? await next() : await login(request, env.DEV_GATE_KEY, users);
  const out = new Response(res.body, res);
  out.headers.set("X-Robots-Tag", "noindex");
  return out;
}
