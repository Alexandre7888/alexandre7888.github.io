// api/index.js
const WORKER_URL = "https://proud-flower-677b.braatzjunioralexandre5.workers.dev";

export default async function handler(req, res) {
  const { action, id, token, share, download, owner, type, name } = req.query;
  if (!action) return res.status(400).send("Ação não especificada.");

  // ---------- VIEW ----------
  if (action === "view") {
    if (!id && !share) return res.status(400).send("ID ou share obrigatório.");

    // ⭐ Se tem share, usa a rota pública do Worker (sem token)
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

      const html = buildHtml({ id, token, share, owner, type, name, isFolder, contentType });
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      return res.send(html);
    } catch (e) {
      console.error("view error:", e);
      return res.status(500).send("Erro.");
    }
  }

  // ---------- STREAM ----------
  if (action === "stream") {
    // ⭐ Se tem share, stream vem da rota pública (sem token)
    const workerUrl = share
      ? `${WORKER_URL}/api/workspace/public/${encodeURIComponent(share)}`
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

// ============================================================
// HTML que monta o componente React (visualizador)
// ============================================================
function buildHtml({ id, token, share, owner, type, name, isFolder, contentType }) {
  const safe = v => String(v || "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Visualizador kloewa</title>
<link rel="icon" type="image/png" href="https://api.kloewa.ooguy.com/assets/icon.png">
<script crossorigin src="https://unpkg.com/react@18/umd/react.production.min.js"></script>
<script crossorigin src="https://unpkg.com/react-dom@18/umd/react-dom.production.min.js"></script>
<script src="https://unpkg.com/@babel/standalone/babel.min.js"></script>
<style>
  :root{--bg1:#0a0e1a;--bg2:#05070f;--surface:#101626;--surface2:#151c30;--border:#1f2a44;--text:#e8eef8;--text2:#8fa0bd;--accent:#4f8cff;--accent2:#7aa8ff;--err:#ef4444;}
  *{box-sizing:border-box;margin:0;padding:0}
  html,body{height:100%;background:radial-gradient(circle at 30% 20%,var(--bg1),var(--bg2));color:var(--text);font-family:'Segoe UI',system-ui,sans-serif}
  #root{height:100%;display:flex;flex-direction:column}
  .viewer-top{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 16px;background:rgba(16,22,38,.8);border-bottom:1px solid var(--border);color:#fff;flex-shrink:0}
  .viewer-title{font-size:.95rem;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:1}
  .viewer-actions{display:flex;gap:8px;flex-shrink:0}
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
  data-isfolder="${isFolder ? "1" : "0"}"
  data-ct="${safe(contentType)}"></div>

<script type="text/babel" data-presets="react">
  const { useEffect, useRef, useState, useCallback } = React;
  const root = document.getElementById("root");
  const P = {
    id: root.dataset.id,
    token: root.dataset.token,
    share: root.dataset.share,
    owner: root.dataset.owner,
    type: root.dataset.type || "file",
    name: root.dataset.name || "Arquivo",
    isFolder: root.dataset.isfolder === "1",
    ct: root.dataset.ct || ""
  };

  // ⭐ stream com share usa a rota pública; sem share usa view com token
  const streamUrl = (fid, dl) => {
    if (P.share) {
      return \`/api?action=stream&share=\${encodeURIComponent(P.share)}&id=\${encodeURIComponent(fid || P.id)}&type=file\${dl ? "&download=true" : ""}\`;
    }
    return \`/api?action=stream&id=\${encodeURIComponent(fid || P.id)}&token=\${encodeURIComponent(P.token || "")}\${dl ? "&download=true" : ""}\`;
  };

  const isImg = (t, n) => /^image\\//.test(t || "") || /\\.(png|jpe?g|gif|webp|svg|bmp)$/i.test(n || "");
  const isVideo = (t, n) => /^video\\//.test(t || "") || /\\.(mp4|webm|mov|m4v|ogv)$/i.test(n || "");
  const isAudio = (t, n) => /^audio\\//.test(t || "") || /\\.(mp3|wav|ogg|m4a|aac|flac)$/i.test(n || "");
  const isPdf = (t, n) => /pdf/.test(t || "") || /\\.pdf$/i.test(n || "");
  const isText = (t, n) => /^text\\//.test(t || "") || /\\.(txt|md|csv|json|log|xml|html|css|js|ts)$/i.test(n || "");
  const fmtTime = s => { if (!isFinite(s) || s < 0) s = 0; return \`\${Math.floor(s / 60)}:\${String(Math.floor(s % 60)).padStart(2, "0")}\`; };

  function AudioPlayer({ src, name }) {
    const audioRef = useRef(null);
    const [playing, setPlaying] = useState(false);
    const [cur, setCur] = useState(0);
    const [tot, setTot] = useState(0);
    const [vol, setVol] = useState(1);
    const [muted, setMuted] = useState(false);
    useEffect(() => {
      const a = audioRef.current; if (!a) return;
      const onPlay = () => setPlaying(true), onPause = () => setPlaying(false), onEnd = () => setPlaying(false);
      const onMeta = () => setTot(a.duration || 0), onTime = () => setCur(a.currentTime || 0);
      a.addEventListener("play", onPlay); a.addEventListener("pause", onPause); a.addEventListener("ended", onEnd);
      a.addEventListener("loadedmetadata", onMeta); a.addEventListener("timeupdate", onTime);
      return () => { a.removeEventListener("play", onPlay); a.removeEventListener("pause", onPause); a.removeEventListener("ended", onEnd); a.removeEventListener("loadedmetadata", onMeta); a.removeEventListener("timeupdate", onTime); };
    }, []);
    const toggle = () => { const a = audioRef.current; if (!a) return; a.paused ? a.play() : a.pause(); };
    const seek = e => { const a = audioRef.current; if (a && tot) a.currentTime = (Number(e.target.value) / 100) * tot; };
    const changeVol = e => { const v = Number(e.target.value); setVol(v); if (audioRef.current) audioRef.current.volume = v; };
    const toggleMute = () => { const m = !muted; setMuted(m); if (audioRef.current) audioRef.current.muted = m; };
    return (
      <div className="ap">
        <div className="ap-name">{name}</div>
        <audio ref={audioRef} src={src} preload="metadata" />
        <div className="ap-controls">
          <button className="ap-btn" onClick={toggle} title="Play/Pause">
            <svg viewBox="0 0 24 24"><path d={playing ? "M6 5h4v14H6zM14 5h4v14h-4z" : "M8 5v14l11-7z"} /></svg>
          </button>
          <span className="ap-time">{fmtTime(cur)}</span>
          <input className="ap-seek" type="range" min="0" max="100" step="0.1" value={tot ? (cur / tot) * 100 : 0} onChange={seek} />
          <span className="ap-time">{fmtTime(tot)}</span>
          <button className="ap-btn" onClick={toggleMute} title="Volume">
            <svg viewBox="0 0 24 24"><path d={muted ? "M11 5L6 9H2v6h4l5 4V5zM23 9l-6 6M17 9l6 6" : "M11 5L6 9H2v6h4l5 4V5zM15.54 8.46a5 5 0 0 1 0 7.07"} /></svg>
          </button>
          <input className="ap-vol" type="range" min="0" max="1" step="0.05" value={vol} onChange={changeVol} />
        </div>
      </div>
    );
  }

  function Viewer({ file }) {
    const { id, name, type, url, ct } = file;
    const [text, setText] = useState(null);
    useEffect(() => {
      if (isText(ct || type, name) && url) {
        fetch(url).then(r => r.text()).then(t => setText(t.slice(0, 200000))).catch(() => setText(""));
      }
    }, [url, ct, type, name]);
    const isI = isImg(ct || type, name), isV = isVideo(ct || type, name), isA = isAudio(ct || type, name),
          isP = isPdf(ct || type, name), isT = isText(ct || type, name);
    return (
      <div style={{display:"flex",flexDirection:"column",height:"100%"}}>
        <div className="viewer-top">
          <div className="viewer-title">{name || "Arquivo"}</div>
          <div className="viewer-actions">
            <a className="ibtn" href={streamUrl(id, true)} title="Baixar">
              <svg viewBox="0 0 24 24"><path d="M12 4v12M7 11l5 5 5-5M4 20h16" /></svg>
            </a>
            <button className="ibtn" onClick={() => url && window.open(url, "_blank")} title="Abrir em nova aba">
              <svg viewBox="0 0 24 24"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14L21 3" /></svg>
            </button>
          </div>
        </div>
        <div className="viewer-body">
          {isI && <div className="viewer-img"><img src={url} alt={name} /></div>}
          {isV && <div className="viewer-video"><video src={url} controls autoPlay playsInline /></div>}
          {isA && <AudioPlayer src={url} name={name} />}
          {isP && <div className="viewer-pdf"><iframe src={url} title={name} /></div>}
          {isT && <div className="viewer-text"><pre>{text ?? "Carregando..."}</pre></div>}
          {!isI && !isV && !isA && !isP && !isT && (
            <div className="viewer-noprev">
              <p>Pré-visualização não disponível.</p>
              <a className="btn pri" href={streamUrl(id, true)}>Baixar arquivo</a>
            </div>
          )}
        </div>
      </div>
    );
  }

  function FolderList({ files, onOpen }) {
    if (!files.length) return <div className="viewer-noprev"><p>Pasta vazia.</p></div>;
    return (
      <div className="folder-list">
        {files.map(f => (
          <button key={f.id} className="folder-item" onClick={() => onOpen(f)}>
            <span className="fi-ic">📄</span><span className="fi-nm">{f.name}</span>
          </button>
        ))}
      </div>
    );
  }

  function App() {
    const [files, setFiles] = useState([]);
    const [viewer, setViewer] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
      async function load() {
        try {
          if (P.isFolder) {
            const api = P.share
              ? \`/api/workspace/public/\${encodeURIComponent(P.share)}\`
              : \`/api/workspace/view/\${encodeURIComponent(P.id)}?tokenid=\${encodeURIComponent(P.token || "")}&type=file\`;
            const r = await fetch(api);
            if (!r.ok) { setError("Acesso negado."); setLoading(false); return; }
            const data = await r.json();
            setFiles(data.files || []);
            setLoading(false);
          } else {
            const url = streamUrl(P.id);
            setViewer({ id: P.id, name: P.name, type: P.type, url, ct: P.ct });
            setLoading(false);
          }
        } catch { setError("Erro ao carregar."); setLoading(false); }
      }
      load();
    }, []);

    const openFile = useCallback((f) => {
      const url = streamUrl(f.id);
      setViewer({ id: f.id, name: f.name, type: f.type, url, ct: f.type });
    }, []);

    if (loading) return <div className="viewer-noprev"><p>Carregando...</p></div>;
    if (error) return <div className="viewer-noprev"><p>{error}</p></div>;
    return viewer ? <Viewer file={viewer} /> : <FolderList files={files} onOpen={openFile} />;
  }

  ReactDOM.createRoot(root).render(<App />);
</script>
</body>
</html>`;
}