// Kloewa API — UM arquivo só, todas as rotas caem aqui.
// Sem vercel.json: o arquivo api/[rota].js (uma linha, só re-exporta
// este) faz a Vercel mandar todo /api/<rota> pra cá. A rota é lida do
// CAMINHO da URL (/api/criar, /api/chat...), nunca de ?rota=.
// O proxy repassa método/query/corpo ao Worker e devolve o status + o
// corpo como veio, com CORS aberto. SSE (o chat) passa em streaming,
// sem ficar guardando tudo antes de devolver.
// A raiz (/api/) também serve o visualizador de arquivos do Workspace
// (?action=view / ?action=stream), que veio do index.js antigo.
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


// ---------- Arquivos (visualizador do Workspace) ----------
// Era o index.js antigo (commit 845a2189, 15/dez): a rota de arquivos
// sumiu quando o arquivo virou o proxy da API de dev. Volta aqui:
//   /api/?action=view&id=...&share=...&owner=...&type=file
//   /api/?action=stream&id=...&share=...  (download=true baixa o arquivo)
// O arquivo em si vem do Worker (/api/workspace/view/ ou /public/).
async function arquivosView(req, res, q) {
  cors(res);
  if (!q.id && !q.share) { res.statusCode = 400; return res.end("ID ou share obrigatório."); }
  const workerUrl = q.share
    ? `${WORKER_URL}/api/workspace/public/${encodeURIComponent(q.share)}`
    : `${WORKER_URL}/api/workspace/view/${encodeURIComponent(q.id)}?tokenid=${encodeURIComponent(q.token || "")}&type=${encodeURIComponent(q.type || "file")}`;
  try {
    const fileRes = await fetch(workerUrl);
    if (!fileRes.ok) {
      const txt = await fileRes.text().catch(() => "");
      res.statusCode = fileRes.status;
      return res.end(txt || "Acesso negado.");
    }
    const contentType = fileRes.headers.get("content-type") || "application/octet-stream";
    const isFolder = contentType.includes("application/json");
    // Busca o nome real do arquivo via ?meta=true (share ou token).
    let fileName = q.name || "";
    if (!isFolder) {
      try {
        const metaUrl = q.share
          ? `${WORKER_URL}/api/workspace/public/${encodeURIComponent(q.share)}?meta=true`
          : `${WORKER_URL}/api/workspace/view/${encodeURIComponent(q.id)}?tokenid=${encodeURIComponent(q.token || "")}&type=${encodeURIComponent(q.type || "file")}&meta=true`;
        const metaRes = await fetch(metaUrl);
        if (metaRes.ok) {
          const meta = await metaRes.json();
          if (meta && meta.name) fileName = meta.name;
        }
      } catch {}
    }
    const html = buildHtml({ id: q.id, token: q.token, share: q.share, owner: q.owner, type: q.type, name: fileName, folder: q.folder, isFolder, contentType });
    res.statusCode = 200;
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    return res.end(html);
  } catch (e) {
    console.error("view error:", e);
    res.statusCode = 500;
    return res.end("Erro.");
  }
}

async function arquivosStream(req, res, q) {
  cors(res);
  const workerUrl = q.share
    ? `${WORKER_URL}/api/workspace/public/${encodeURIComponent(q.share)}${q.download === "true" ? "?download=true" : ""}`
    : `${WORKER_URL}/api/workspace/view/${encodeURIComponent(q.id || "")}?tokenid=${encodeURIComponent(q.token || "")}&type=${encodeURIComponent(q.type || "file")}${q.download === "true" ? "&download=true" : ""}`;
  try {
    const r = await fetch(workerUrl);
    if (!r.ok) {
      const txt = await r.text().catch(() => "");
      res.statusCode = r.status;
      return res.end(txt || "Erro.");
    }
    res.statusCode = 200;
    res.setHeader("Content-Type", r.headers.get("content-type") || "application/octet-stream");
    const cd = r.headers.get("content-disposition");
    if (cd) res.setHeader("Content-Disposition", cd);
    else if (q.download === "true") res.setHeader("Content-Disposition", 'attachment; filename="arquivo"');
    if (r.body) { Readable.fromWeb(r.body).pipe(res); }
    else { res.end(Buffer.from(await r.arrayBuffer())); }
  } catch (e) {
    console.error("stream error:", e);
    res.statusCode = 500;
    res.end("Erro.");
  }
}

function buildHtml({ id, token, share, owner, type, name, folder, isFolder, contentType }) {
  const safe = v => String(v || "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Visualizador kloewa</title>
<link rel="icon" type="image/png" href="https://api.kloewa.ooguy.com/assets/icon.png">
<style>
  :root{--bg1:#0a0e1a;--bg2:#05070f;--surface:#101626;--surface2:#151c30;--border:#1f2a44;--text:#e8eef8;--text2:#8fa0bd;--accent:#4f8cff;--accent2:#7aa8ff;--err:#ef4444;}
  *{box-sizing:border-box;margin:0;padding:0}
  html,body{height:100%;background:radial-gradient(circle at 30% 20%,var(--bg1),var(--bg2));color:var(--text);font-family:'Segoe UI',system-ui,sans-serif}
  #root{height:100%;display:flex;flex-direction:column}
  .viewer-top{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 16px;background:rgba(16,22,38,.8);border-bottom:1px solid var(--border);color:#fff;flex-shrink:0}
  .viewer-title{font-size:.95rem;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:1}
  .viewer-actions{display:flex;gap:8px;flex-shrink:0;align-items:center}
  .ibtn{width:40px;height:40px;border-radius:10px;border:1px solid var(--border);background:var(--surface2);color:var(--text);display:flex;align-items:center;justify-content:center;cursor:pointer;text-decoration:none}
  .ibtn:hover{border-color:var(--accent);color:var(--accent2)}
  .ibtn svg{width:18px;height:18px;stroke:currentColor;fill:none;stroke-width:2}
  .viewer-body{flex:1;display:flex;align-items:center;justify-content:center;padding:20px;overflow:auto;position:relative}
  .viewer-img img{max-width:100%;max-height:85vh;object-fit:contain;border-radius:8px;box-shadow:0 8px 32px rgba(0,0,0,.6)}
  .viewer-video video{max-width:100%;max-height:85vh;border-radius:12px;background:#000}
  .viewer-pdf iframe{width:100%;height:85vh;max-width:1000px;border:none;border-radius:12px;background:#fff}
  .viewer-text{max-width:900px;width:100%;max-height:85vh;overflow:auto;background:var(--surface);border:1px solid var(--border);border-radius:12px;padding:20px}
  .viewer-text pre{font-family:Consolas,Monaco,monospace;font-size:.85rem;color:var(--text);white-space:pre-wrap;word-break:break-word;line-height:1.5}
  .viewer-noprev{text-align:center;color:var(--text2);padding:40px 20px;background:var(--surface);border:1px solid var(--border);border-radius:16px;max-width:400px;display:flex;flex-direction:column;gap:16px;align-items:center}
  .btn{display:inline-flex;align-items:center;gap:8px;padding:9px 16px;border-radius:10px;border:1px solid var(--border);background:var(--surface2);color:var(--text);font:inherit;font-size:.85rem;font-weight:600;cursor:pointer;text-decoration:none}
  .btn:hover{border-color:var(--accent);color:var(--accent2)}
  .btn.pri{background:var(--accent);border-color:var(--accent);color:#fff}
  .btn.pri:hover{background:var(--accent2);border-color:var(--accent2);color:#fff}
  .ap{background:var(--surface);border:1px solid var(--border);border-radius:16px;padding:24px;max-width:520px;width:100%;display:flex;flex-direction:column;gap:16px;box-shadow:0 8px 32px rgba(0,0,0,.6)}
  .ap-name{font-size:1rem;font-weight:600;color:var(--text);text-align:center;word-break:break-word}
  .ap-controls{display:flex;align-items:center;gap:12px}
  .ap-btn{width:40px;height:40px;border-radius:50%;background:var(--accent);border:none;color:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer;flex-shrink:0;transition:.2s}
  .ap-btn:hover{background:var(--accent2);transform:scale(1.05)}
  .ap-btn svg{width:18px;height:18px;fill:currentColor;stroke:none}
  .ap-time{font-size:.75rem;color:var(--text2);font-variant-numeric:tabular-nums;min-width:36px;text-align:center}
  .ap-seek{flex:1;height:4px;-webkit-appearance:none;appearance:none;background:var(--border);border-radius:2px;outline:none;cursor:pointer}
  .ap-seek::-webkit-slider-thumb{-webkit-appearance:none;appearance:none;width:14px;height:14px;border-radius:50%;background:var(--accent);cursor:pointer;border:2px solid var(--surface)}
  .ap-vol{width:70px;height:4px;-webkit-appearance:none;appearance:none;background:var(--border);border-radius:2px;outline:none;cursor:pointer}
  .ap-vol::-webkit-slider-thumb{-webkit-appearance:none;appearance:none;width:12px;height:12px;border-radius:50%;background:var(--accent);cursor:pointer}
  .folder-list{display:flex;flex-direction:column;gap:8px;width:100%;max-width:700px}
  .folder-item{display:flex;align-items:center;gap:10px;padding:12px 14px;background:var(--surface);border:1px solid var(--border);border-radius:10px;color:var(--text);cursor:pointer;font:inherit;text-align:left;width:100%;transition:.2s}
  .folder-item:hover{border-color:var(--accent);transform:translateX(2px)}
  .fi-ic{font-size:1.1rem}
  .fi-nm{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:1}
  @media(max-width:600px){.viewer-top{padding:10px 12px}.viewer-actions .ibtn{width:36px;height:36px}.viewer-body{padding:8px}.viewer-pdf iframe{height:78vh}.ap{padding:16px}.ap-vol{display:none}}
</style>
</head>
<body>
<div id="root"
  data-id="${safe(id)}"
  data-token="${safe(token)}"
  data-share="${safe(share)}"
  data-owner="${safe(owner)}"
  data-type="${safe(type || "file")}"
  data-name="${safe(name || "")}"
  data-folder="${safe(folder || "")}"
  data-isfolder="${isFolder ? "1" : "0"}"
  data-ct="${safe(contentType)}"></div>
<script src="/workspace/viewer.js"></script>
</body>
</html>`;
}

module.exports = async (req, res) => {
  if (preflight(req, res)) return;

  const rota = rotaDoCaminho(req);
  // A query vem da URL (authId, ts, sig...). Se a Vercel puser um "rota"
  // na query, tira — a rota já veio do caminho.
  const query = { ...(req.query || {}) };
  delete query.rota;

  if (rota === "" || rota === "index") {
    if (query.action === "view") return arquivosView(req, res, query);
    if (query.action === "stream") return arquivosStream(req, res, query);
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
