import { get, put, list, del } from "@vercel/blob";
import crypto from "node:crypto";

const AUTH_PATH = "auth.json";
const DATA_PREFIX = "data/";
const KEEP_VERSIONS = 30;
export const SESSION_DAYS = 180;
const COOKIE = "pm_session";

export function json(body, status = 200, headers = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...headers }
  });
}

async function readJson(pathname) {
  try {
    const r = await get(pathname, { access: "private" });
    if (!r || r.statusCode !== 200) return null;
    return JSON.parse(await new Response(r.stream).text());
  } catch (err) {
    if (err && /not ?found/i.test(String(err.name) + " " + String(err.message))) return null;
    throw err;
  }
}

export const readAuth = () => readJson(AUTH_PATH);

export async function writeAuth(obj) {
  await put(AUTH_PATH, JSON.stringify(obj), {
    access: "private",
    allowOverwrite: true,
    addRandomSuffix: false,
    contentType: "application/json"
  });
}

/* Every save is a new file under data/ so a read never gets an old cached copy.
   The newest file wins and only the last few are kept. */
export async function readData() {
  const { blobs } = await list({ prefix: DATA_PREFIX, limit: 1000 });
  if (!blobs.length) return null;
  blobs.sort((a, b) => (a.pathname < b.pathname ? -1 : a.pathname > b.pathname ? 1 : 0));
  const data = await readJson(blobs[blobs.length - 1].pathname);
  return data ? { data, blobs } : null;
}

export async function writeData(data, oldBlobs = []) {
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const name = DATA_PREFIX + stamp + "-" + crypto.randomBytes(3).toString("hex") + ".json";
  await put(name, JSON.stringify(data), {
    access: "private",
    addRandomSuffix: false,
    contentType: "application/json"
  });
  const drop = oldBlobs.slice(0, Math.max(0, oldBlobs.length + 1 - KEEP_VERSIONS));
  if (drop.length) {
    try { await del(drop.map((b) => b.url)); } catch (err) { /* old copies can wait */ }
  }
}

export const hashPassword = (password, salt) => crypto.scryptSync(password, salt, 32).toString("hex");

export function safeEqual(a, b) {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

export function makeSession(secret) {
  const exp = Date.now() + SESSION_DAYS * 864e5;
  const sig = crypto.createHmac("sha256", secret).update(String(exp)).digest("hex");
  return exp + "." + sig;
}

function validSession(token, secret) {
  if (!token || !secret) return false;
  const [exp, sig] = token.split(".");
  if (!exp || !sig || Number(exp) < Date.now()) return false;
  const want = crypto.createHmac("sha256", secret).update(exp).digest("hex");
  return safeEqual(sig, want);
}

function readCookie(request, name) {
  const header = request.headers.get("cookie") || "";
  for (const part of header.split(";")) {
    const i = part.indexOf("=");
    if (i > 0 && part.slice(0, i).trim() === name) return decodeURIComponent(part.slice(i + 1).trim());
  }
  return "";
}

export async function isSignedIn(request, auth) {
  const a = auth === undefined ? await readAuth() : auth;
  return !!a && validSession(readCookie(request, COOKIE), a.secret);
}

export const sessionCookie = (token) =>
  `${COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${SESSION_DAYS * 86400}`;

export const clearCookie = () => `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;
