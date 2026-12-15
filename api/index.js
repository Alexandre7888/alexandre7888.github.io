// api/index.js
const WORKER_URL = "https://proud-flower-677b.braatzjunioralexandre5.workers.dev";

export default async function handler(req, res) {
  const { action, id, token, share, download, owner, type, name, folder } = req.query;
  if (!action) return res.status(400).send("Ação não especificada.");

  // ---------- VIEW ----------
  if (action === "view") {
    if (!id && !share) return res.status(400).send("ID ou share obrigatório.");

    const workerUrl = share
      ? `${WORKER_URL}/api/workspace/public/${encodeURIComponent(share)}`
      : `${WORKER_URL}/api/workspace/view/${encodeURIComponent(id)}?tokenid=${encodeURIComponent(token || "")}&type=${encodeURIComponent(type || "file")}`;

    try {
      const fileRes = await fetch(workerUrl);
      if (!fileRes.ok) {
        const txt = await fileRes.text().catch(() => "");
        return res.status(fileRes.status).send(txt || "Acesso negado.");
      }

      const contentType = fileRes.headers.get("content-type") || "application/octet-stream";
      const isFolder = contentType.includes("application/json");

      // ⭐ Busca o nome real do arquivo via ?meta=true (share ou token)
      let fileName = name || "";
      if (!isFolder) {
        try {
          const metaUrl = share
            ? `${WORKER_URL}/api/workspace/public/${encodeURIComponent(share)}?meta=true`
            : `${WORKER_URL}/api/workspace/view/${encodeURIComponent(id)}?tokenid=${encodeURIComponent(token || "")}&type=${encodeURIComponent(type || "file")}&meta=true`;
          const metaRes = await fetch(metaUrl);
          if (metaRes.ok) {
            const meta = await metaRes.json();
            if (meta && meta.name) fileName = meta.name;
          }
        } catch {}
      }

      const html = buildHtml({ id, token, share, owner, type, name: fileName, folder, isFolder, contentType });
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      return res.send(html);
    } catch (e) {
      console.error("view error:", e);
      return res.status(500).send("Erro.");
    }
  }

  // ---------- STREAM ----------
  if (action === "stream") {
    const workerUrl = share
      ? `${WORKER_URL}/api/workspace/public/${encodeURIComponent(share)}${download === "true" ? "?download=true" : ""}`
      : `${WORKER_URL}/api/workspace/view/${encodeURIComponent(id)}?tokenid=${encodeURIComponent(token || "")}&type=${encodeURIComponent(type || "file")}${download === "true" ? "&download=true" : ""}`;

    try {
      const response = await fetch(workerUrl);
      if (!response.ok) {
        const txt = await response.text().catch(() => "");
        return res.status(response.status).send(txt || "Erro.");
      }

      res.setHeader("Content-Type", response.headers.get("content-type") || "application/octet-stream");
      const cd = response.headers.get("content-disposition");
      if (cd) res.setHeader("Content-Disposition", cd);
      else if (download === "true") res.setHeader("Content-Disposition", `attachment; filename="arquivo"`);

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
