import crypto from "node:crypto";
import {
  json, readAuth, writeAuth, hashPassword, safeEqual, makeSession,
  isSignedIn, sessionCookie, clearCookie
} from "./_lib.js";

export async function GET(request) {
  const auth = await readAuth();
  return json({ setup: !!auth, signedIn: await isSignedIn(request, auth) });
}

export async function POST(request) {
  let body;
  try { body = await request.json(); } catch (err) { return json({ error: "Bad request." }, 400); }
  const action = body && body.action;
  const auth = await readAuth();

  if (action === "setup") {
    if (auth) return json({ error: "A password is already set. Sign in with it." }, 409);
    const code = process.env.SETUP_CODE || "";
    const given = typeof body.code === "string" ? body.code.trim().toUpperCase() : "";
    if (!code || !safeEqual(given, code.toUpperCase())) return json({ error: "That setup code is wrong." }, 403);
    if (typeof body.password !== "string" || body.password.length < 8) {
      return json({ error: "Use at least 8 characters." }, 400);
    }
    const salt = crypto.randomBytes(16).toString("hex");
    const secret = crypto.randomBytes(32).toString("hex");
    await writeAuth({ salt, hash: hashPassword(body.password, salt), secret, createdAt: new Date().toISOString() });
    return json({ ok: true }, 200, { "Set-Cookie": sessionCookie(makeSession(secret)) });
  }

  if (action === "login") {
    if (!auth) return json({ error: "No password is set yet." }, 409);
    await new Promise((r) => setTimeout(r, 400));
    const ok = typeof body.password === "string" && safeEqual(hashPassword(body.password, auth.salt), auth.hash);
    if (!ok) return json({ error: "Wrong password." }, 401);
    return json({ ok: true }, 200, { "Set-Cookie": sessionCookie(makeSession(auth.secret)) });
  }

  if (action === "logout") return json({ ok: true }, 200, { "Set-Cookie": clearCookie() });

  return json({ error: "Unknown action." }, 400);
}
