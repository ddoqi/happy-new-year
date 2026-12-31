// api/card.js
import crypto from "node:crypto";

const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
const SUPABASE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_ANON_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

function headers(extra = {}) {
  return {
    apikey: SUPABASE_KEY,
    Authorization: `Bearer ${SUPABASE_KEY}`,
    "Content-Type": "application/json",
    ...extra,
  };
}

export default async function handler(req, res) {
  if (!SUPABASE_URL || !SUPABASE_KEY) {
    return res.status(500).json({ error: "Supabase 환경변수가 없어요" });
  }

  if (req.method === "POST") {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : (req.body || {});
    const to = String(body.to || "").trim().slice(0, 20);
    const from = String(body.from || "").trim().slice(0, 20);
    const msg = String(body.msg || "").trim().slice(0, 500);
    if (!to || !from || !msg) {
      return res.status(400).json({ error: "내용이 비어 있어요" });
    }

    const id = crypto.randomBytes(4).toString("base64url").slice(0, 6);
    const r = await fetch(`${SUPABASE_URL}/rest/v1/cards`, {
      method: "POST",
      headers: headers({ Prefer: "return=minimal" }),
      body: JSON.stringify({ id, to_name: to, from_name: from, msg }),
    });
    if (!r.ok) return res.status(500).json({ error: await r.text() });
    return res.status(200).json({ id });
  }

  if (req.method === "GET") {
    const id = String(req.query.id || "").trim();
    if (!id) return res.status(400).json({ error: "id 없음" });
    const r = await fetch(
      `${SUPABASE_URL}/rest/v1/cards?id=eq.${encodeURIComponent(id)}&select=to_name,from_name,msg&limit=1`,
      { headers: headers() }
    );
    if (!r.ok) return res.status(500).json({ error: await r.text() });
    const rows = await r.json();
    if (!rows.length) return res.status(404).json({ error: "편지를 못 찾았어요" });
    return res.status(200).json({
      to: rows[0].to_name,
      from: rows[0].from_name,
      msg: rows[0].msg,
    });
  }

  return res.status(405).json({ error: "Method not allowed" });
}
