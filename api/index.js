// api/index.js
const WORKER_URL = "https://proud-flower-677b.braatzjunioralexandre5.workers.dev";

export default async function handler(req, res) {
  const { action, id, token, share, download, owner, type } = req.query;
  if (!action) return res.status(400).send("Ação não especificada.");

  // ---------- VIEW (HTML com player) ----------
  if (action === "view") {
    if (!id) return res.status(400).send("ID obrigatório.");

    const workerUrl = share
      ? `${WORKER_URL}/api/workspace/public/${encodeURIComponent(share)}`
      : `${WORKER_URL}/api/workspace/view/${encodeURIComponent(id)}?tokenid=${encodeURIComponent(token || "")}&type=${encodeURIComponent(type || "file")}`;

    try {
      const fileRes = await fetch(workerUrl);
      if (!fileRes.ok) return res.status(fileRes.status).send("Acesso negado.");

      const contentType = fileRes.headers.get("content-type") || "application/octet-stream";
      const q = (extra = "") => `/api?action=stream&id=${encodeURIComponent(id)}&token=${encodeURIComponent(token || "")}&share=${encodeURIComponent(share || "")}&owner=${encodeURIComponent(owner || "")}&type=${encodeURIComponent(type || "file")}${extra}`;

      let mediaHtml = "";

      if (contentType.includes("application/json")) {
        const data = await fileRes.json();
        const list = (data.files || []).map(f => `
          <li class="item">
            <a href="/api?action=view&id=${encodeURIComponent(f.id)}&token=${encodeURIComponent(token || "")}&share=${encodeURIComponent(share || "")}&owner=${encodeURIComponent(owner || "")}&type=file">
              <span class="ic">📄</span><span class="nm">${escapeHtml(f.name || "arquivo")}</span>
            </a>
          </li>`).join("");
        mediaHtml = `<div class="folder"><h3>Conteúdo da pasta</h3><ul class="list">${list || '<li class="vazio">Pasta vazia.</li>'}</ul></div>`;
      } else if (contentType.startsWith("image/")) {
        mediaHtml = `<img src="${q()}" alt="" class="media-img" />`;
      } else if (contentType.includes("pdf")) {
        mediaHtml = `<iframe src="${q()}" class="media-pdf" title="PDF"></iframe>`;
      } else if (contentType.startsWith("video/")) {
        mediaHtml = `<video controls autoplay playsinline class="media-video"><source src="${q()}" type="${contentType}"></video>`;
      } else if (contentType.startsWith("audio/")) {
        mediaHtml = `
          <div class="audio-card">
            <div class="audio-name">${escapeHtml(owner || "Áudio")}</div>
            <audio controls class="audio-el"><source src="${q()}" type="${contentType}"></audio>
          </div>`;
      } else if (contentType.startsWith("text/")) {
        const txt = await fileRes.text();
        mediaHtml = `<pre class="media-text">${escapeHtml(txt.slice(0, 200000))}</pre>`;
      } else {
        mediaHtml = `<div class="noprev"><p>Formato não suportado para pré-visualização.</p>
          <a class="btn-pri" href="${q("&download=true")}">Baixar arquivo</a></div>`;
      }

      const html = `<!DOCTYPE html>
<html lang="pt-br">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Visualizador kloewa</title>
<link rel="icon" type="image/png" href="https://api.kloewa.ooguy.com/assets/icon.png">
<style>
  :root{--bg1:#0a0e1a;--bg2:#05070f;--surface:#101626;--border:#1f2a44;--text:#e8eef8;--text2:#8fa0bd;--accent:#4f8cff;--accent2:#7aa8ff;--err:#ef4444;}
  *{box-sizing:border-box;margin:0;padding:0}
  html,body{height:100%;background:radial-gradient(circle at 30% 20%,var(--bg1),var(--bg2));color:var(--text);font-family:'Segoe UI',system-ui,sans-serif}
  body{display:flex;flex-direction:column}
  .top{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 16px;background:rgba(16,22,38,.8);border-bottom:1px solid var(--border);backdrop-filter:blur(8px);position:sticky;top:0;z-index:10}
  .top h1{font-size:1rem;display:flex;align-items:center;gap:8px}
  .top h1 svg{width:20px;height:20px;stroke:var(--accent);fill:none;stroke-width:2}
  .actions{display:flex;gap:8px;flex-wrap:wrap}
  .btn{display:inline-flex;align-items:center;gap:8px;padding:9px 14px;border-radius:10px;border:1px solid var(--border);background:var(--surface);color:var(--text);text-decoration:none;font-weight:600;font-size:.82rem}
  .btn:hover{border-color:var(--accent);color:var(--accent2)}
  .btn-pri{background:var(--accent);border-color:var(--accent);color:#fff}
  .btn-pri:hover{background:var(--accent2);border-color:var(--accent2);color:#fff}
  .content{flex:1;display:flex;align-items:center;justify-content:center;padding:16px;overflow:auto}
  .media-img{max-width:100%;max-height:85vh;border-radius:12px;box-shadow:0 12px 40px rgba(0,0,0,.6)}
  .media-video{max-width:100%;max-height:85vh;border-radius:12px;background:#000;box-shadow:0 12px 40px rgba(0,0,0,.6)}
  .media-pdf{width:100%;max-width:1000px;height:85vh;border:none;border-radius:12px;background:#fff}
  .media-text{max-width:900px;width:100%;max-height:85vh;overflow:auto;background:var(--surface);border:1px solid var(--border);border-radius:12px;padding:18px;white-space:pre-wrap;word-break:break-word;font-family:Consolas,Monaco,monospace;font-size:.85rem;line-height:1.5}
  .audio-card{background:var(--surface);border:1px solid var(--border);border-radius:16px;padding:24px;max-width:520px;width:100%;display:flex;flex-direction:column;gap:14px;box-shadow:0 12px 40px rgba(0,0,0,.6)}
  .audio-name{font-weight:600;text-align:center;word-break:break-word}
  .audio-el{width:100%}
  .folder{width:100%;max-width:700px;background:var(--surface);border:1px solid var(--border);border-radius:16px;padding:20px}
  .folder h3{margin-bottom:14px;font-size:1rem}
  .list{list-style:none;display:flex;flex-direction:column;gap:8px}
  .item a{display:flex;align-items:center;gap:10px;padding:12px 14px;background:var(--surface);border:1px solid var(--border);border-radius:10px;color:var(--text);text-decoration:none;transition:.2s}
  .item a:hover{border-color:var(--accent);transform:translateX(2px)}
  .ic{font-size:1.1rem}
  .nm{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:1}
  .vazio{padding:20px;text-align:center;color:var(--text2)}
  .noprev{text-align:center;display:flex;flex-direction:column;gap:14px;align-items:center;background:var(--surface);border:1px solid var(--border);border-radius:16px;padding:30px}
  @media(max-width:600px){.top{flex-direction:column;align-items:stretch}.actions{justify-content:flex-end}.content{padding:8px}.media-pdf{height:78vh}.media-video,.media-img{max-height:75vh}}
</style>
</head>
<body>
  <div class="top">
    <h1>
      <svg viewBox="0 0 24 24"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/></svg>
      Visualizador kloewa
    </h1>
    <div class="actions">
      <a class="btn-pri btn" href="https://kloewa.ooguy.com/workspace/?id=${encodeURIComponent(id)}&owner=${encodeURIComponent(owner || "")}&type=${encodeURIComponent(type || "file")}">Salvar no Workspace</a>
      <a class="btn" href="${q("&download=true")}">Baixar</a>
    </div>
  </div>
  <div class="content">${mediaHtml}</div>
</body>
</html>`;
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      return res.send(html);
    } catch (e) {
      console.error("view error:", e);
      return res.status(500).send("Erro.");
    }
  }

  // ---------- STREAM (proxy) ----------
  if (action === "stream") {
    const workerUrl = share
      ? `${WORKER_URL}/api/workspace/public/${encodeURIComponent(share)}`
      : `${WORKER_URL}/api/workspace/view/${encodeURIComponent(id)}?tokenid=${encodeURIComponent(token || "")}&type=${encodeURIComponent(type || "file")}${download === "true" ? "&download=true" : ""}`;

    try {
      const response = await fetch(workerUrl);
      if (!response.ok) return res.status(response.status).send("Erro.");

      res.setHeader("Content-Type", response.headers.get("content-type") || "application/octet-stream");
      if (download === "true") {
        const cd = response.headers.get("content-disposition") || "";
        const m = cd.match(/filename="?([^";]+)"?/i);
        const fileName = m ? decodeURIComponent(m[1]) : "arquivo";
        res.setHeader("Content-Disposition", `attachment; filename="${encodeURIComponent(fileName)}"`);
      }

      const reader = response.body?.getReader?.();
      if (!reader) {
        const buffer = await response.arrayBuffer();
        return res.send(Buffer.from(buffer));
      }
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        res.write(Buffer.from(value));
      }
      return res.end();
    } catch (e) {
      console.error("stream error:", e);
      return res.status(500).send("Erro.");
    }
  }

  return res.status(404).send("Ação não encontrada.");
}

function escapeHtml(s) {
  return String(s || "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}