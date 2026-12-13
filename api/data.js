import { json, isSignedIn, readData, writeData } from "./_lib.js";

const STATUSES = ["paid", "unpaid", "upcoming", "confirm", "skip"];
const ID = /^[a-z0-9][a-z0-9-]{0,99}$/;
const ISO = /^\d{4}-\d{2}-\d{2}$/;

async function seed() {
  try {
    if (process.env.INVOICE_SEED) return JSON.parse(process.env.INVOICE_SEED);
  } catch (err) { /* fall through to an empty start */ }
  return { clients: {}, entries: {} };
}

export async function GET(request) {
  if (!(await isSignedIn(request))) return json({ error: "Sign in first." }, 401);
  const cur = await readData();
  if (cur) return json(cur.data);
  const start = await seed();
  start.updatedAt = new Date().toISOString();
  await writeData(start, []);
  return json(start);
}

export async function POST(request) {
  if (!(await isSignedIn(request))) return json({ error: "Sign in first." }, 401);
  let body;
  try { body = await request.json(); } catch (err) { return json({ error: "Bad request." }, 400); }
  const { id, status, create } = body || {};
  if (typeof id !== "string" || !ID.test(id)) return json({ error: "Bad entry id." }, 400);
  if (!STATUSES.includes(status)) return json({ error: "Bad status." }, 400);

  const cur = await readData();
  if (!cur) return json({ error: "Open the page again and retry." }, 409);
  const data = cur.data;
  data.entries = data.entries || {};

  if (data.entries[id]) {
    data.entries[id] = { ...data.entries[id], status };
  } else if (create && typeof create === "object") {
    const { client, start, end, amount } = create;
    if (!data.clients || !data.clients[client]) return json({ error: "Unknown client." }, 400);
    if (!ISO.test(start) || !ISO.test(end)) return json({ error: "Bad dates." }, 400);
    if (amount != null && (typeof amount !== "number" || !isFinite(amount))) return json({ error: "Bad amount." }, 400);
    data.entries[id] = { client, kind: "week", start, end, amount: amount == null ? null : amount, status };
  } else {
    return json({ error: "That entry doesn't exist." }, 404);
  }

  data.updatedAt = new Date().toISOString();
  await writeData(data, cur.blobs);
  return json(data);
}
