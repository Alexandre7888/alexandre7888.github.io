// Kloewa API — UM arquivo só, todas as rotas caem aqui.
// Sem vercel.json: o arquivo api/[rota].js (uma linha, só re-exporta
// este) faz a Vercel mandar todo /api/<rota> pra cá. A rota é lida do
// CAMINHO da URL (/api/criar, /api/chat...), nunca de ?rota=.
// O proxy repassa método/query/corpo ao Worker e devolve o status + o
// corpo como veio, com CORS aberto. SSE (o chat) passa em streaming,
// sem ficar guardando tudo antes de devolver.
const WORKER_URL = (process.env.WORKER_URL || "https://proud-flower-677b.braatzjunioralexandre5.workers.dev").replace(/\/$/, "");
const { Readable } = require("stream");

function cors(res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
}

function preflight(req, res) {
  if (req.method === "OPTIONS") { cors(res); res.statusCode = 204; res.end(); return true; }
  return false;
}

async function readJson(req) {
  if (req.body !== undefined && req.body !== null && req.body !== "") {
    if (typeof req.body === "object") return req.body;
    try { return JSON.parse(req.body); } catch { return {}; }
  }
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const raw = Buffer.concat(chunks).toString("utf8");
  if (!raw) return {};
  try { return JSON.parse(raw); } catch { return {}; }
}

// Rota a partir do caminho: /api/criar -> "criar".
// /api, /api/ e /api/index -> "" (health).
function rotaDoCaminho(req) {
  let p = "/";
  try { p = new URL(req.url || "/", "http://x").pathname; } catch { p = String(req.url || "/").split("?")[0]; }
  p = p.replace(/^\/api\/?/, "").replace(/^\/+|\/+$/g, "");
  return p;
}

// Chama o Worker. JSON volta parseado; o resto (SSE do chat) volta em
// streaming, sem guardar tudo antes.
async function chamarWorker(res, path, { method = "GET", query = {}, body = null } = {}) {
  const url = new URL(WORKER_URL + path);
  for (const [k, v] of Object.entries(query || {})) {
    if (v !== undefined && v !== null && v !== "") url.searchParams.set(k, String(v));
  }
  const init = { method, headers: { "Content-Type": "application/json" } };
  if (body !== null && body !== undefined) init.body = JSON.stringify(body);
  const r = await fetch(url.toString(), init);
  const tipo = r.headers.get("content-type") || "";
  cors(res);
  res.statusCode = r.status;
  if (tipo.includes("application/json")) {
    const texto = await r.text();
    res.setHeader("Content-Type", "application/json");
    res.end(texto);
    return;
  }
  // SSE ou outro texto: passa direto, em streaming.
  res.setHeader("Content-Type", tipo || "text/plain");
  if (r.body) { Readable.fromWeb(r.body).pipe(res); }
  else { res.end(await r.text()); }
}

function send(res, status, data) {
  cors(res);
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json");
  res.end(JSON.stringify(data));
}

// rota -> como repassar ao Worker.
// corpoNaQuery: o Worker lê tudo da URL (criar e refresh).
// soQuery: só a query, sem corpo (perfil, GET).
// corpoJson: POST com corpo JSON (revogar, token, chat, workspace).
const ROTAS = {
  "criar":     { worker: "/AuthCreateAuthIdByApp", metodo: "POST", corpoNaQuery: true },
  "perfil":    { worker: "/GetProfileByAuthId",    metodo: "GET",  soQuery: true },
  "refresh":   { worker: "/RefreshAuthId",         metodo: "POST", corpoNaQuery: true },
  "revogar":   { worker: "/RevogarAuthId",         metodo: "POST", corpoJson: true, comQuery: true },
  "token":     { worker: "/AuthClientToken",       metodo: "POST", corpoJson: true },
  "chat":      { worker: "/api/dev/chat",          metodo: "POST", corpoJson: true },
  "workspace": { worker: "/api/dev/workspace",     metodo: "POST", corpoJson: true },
  "sessao":    { worker: "/api/dev/sessao",        metodo: "GET",  soQuery: true },
};

module.exports = async (req, res) => {
  if (preflight(req, res)) return;

  const rota = rotaDoCaminho(req);
  // A query vem da URL (authId, ts, sig...). Se a Vercel puser um "rota"
  // na query, tira — a rota já veio do caminho.
  const query = { ...(req.query || {}) };
  delete query.rota;

  if (rota === "" || rota === "index") {
    return send(res, 200, { ok: true, nome: "Kloewa API", versao: "1.0" });
  }

  const r = ROTAS[rota];
  if (!r) return send(res, 404, { ok: false, erro: "rota não encontrada" });
  if (req.method !== r.metodo) return send(res, 405, { ok: false, erro: "método não permitido" });

  if (r.soQuery) {
    return chamarWorker(res, r.worker, { method: "GET", query });
  }
  const body = await readJson(req);
  if (r.corpoNaQuery) {
    return chamarWorker(res, r.worker, { method: "GET", query: { ...query, ...body } });
  }
  return chamarWorker(res, r.worker, { method: "POST", query: r.comQuery ? query : {}, body });
};
