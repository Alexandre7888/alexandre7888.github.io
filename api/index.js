// api/index.js
const WORKER_URL = "https://proud-flower-677b.braatzjunioralexandre5.workers.dev";

export default async function handler(req, res) {
  const { action, id, token, share, download, owner, type, name } = req.query;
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

// ============================================================
// HTML + JS PURO do visualizador (sem React/Babel)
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
  .loading{padding:40px;color:var(--text2);text-align:center}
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

<script>
(function () {
  "use strict";
  var root = document.getElementById("root");
  var P = {
    id: root.dataset.id || "",
    token: root.dataset.token || "",
    share: root.dataset.share || "",
    owner: root.dataset.owner || "",
    type: root.dataset.type || "file",
    name: root.dataset.name || "Arquivo",
    isFolder: root.dataset.isfolder === "1",
    ct: root.dataset.ct || ""
  };

  function el(tag, attrs, kids) {
    var e = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        if (k === "class") e.className = attrs[k];
        else if (k.indexOf("on") === 0) e.addEventListener(k.slice(2), attrs[k]);
        else e.setAttribute(k, attrs[k]);
      });
    }
    (kids || []).forEach(function (k) {
      if (k == null) return;
      e.appendChild(typeof k === "string" ? document.createTextNode(k) : k);
    });
    return e;
  }

  function svg(path) {
    var s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    s.setAttribute("viewBox", "0 0 24 24");
    var p = document.createElementNS("http://www.w3.org/2000/svg", "path");
    p.setAttribute("d", path);
    s.appendChild(p);
    return s;
  }

  function streamUrl(fid, dl) {
    if (P.share) {
      return "/api?action=stream&share=" + encodeURIComponent(P.share) +
        "&id=" + encodeURIComponent(fid || P.id) +
        "&type=file" + (dl ? "&download=true" : "");
    }
    return "/api?action=stream&id=" + encodeURIComponent(fid || P.id) +
      "&token=" + encodeURIComponent(P.token || "") +
      (dl ? "&download=true" : "");
  }

  function isImg(t, n) { return /^image\//.test(t || "") || /\.(png|jpe?g|gif|webp|svg|bmp)$/i.test(n || ""); }
  function isVideo(t, n) { return /^video\//.test(t || "") || /\.(mp4|webm|mov|m4v|ogv)$/i.test(n || ""); }
  function isAudio(t, n) { return /^audio\//.test(t || "") || /\.(mp3|wav|ogg|m4a|aac|flac)$/i.test(n || ""); }
  function isPdf(t, n) { return /pdf/.test(t || "") || /\.pdf$/i.test(n || ""); }
  function isText(t, n) { return /^text\//.test(t || "") || /\.(txt|md|csv|json|log|xml|html|css|js|ts)$/i.test(n || ""); }
  function fmtTime(s) {
    if (!isFinite(s) || s < 0) s = 0;
    return Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0");
  }

  function audioPlayer(src, name) {
    var audio = el("audio", { src: src, preload: "metadata" });
    var playBtn = el("button", { class: "ap-btn", type: "button", title: "Play/Pause" }, [svg("M8 5v14l11-7z")]);
    var seek = el("input", { type: "range", class: "ap-seek", min: "0", max: "100", value: "0", step: "0.1" });
    var cur = el("span", { class: "ap-time" }, ["0:00"]);
    var tot = el("span", { class: "ap-time" }, ["0:00"]);
    var volBtn = el("button", { class: "ap-btn", type: "button", title: "Volume" }, [svg("M11 5L6 9H2v6h4l5 4V5zM15.54 8.46a5 5 0 0 1 0 7.07")]);
    var vol = el("input", { type: "range", class: "ap-vol", min: "0", max: "1", step: "0.05", value: "1" });

    var playing = false;
    function setPlay() { playBtn.replaceChildren(svg(playing ? "M6 5h4v14H6zM14 5h4v14h-4z" : "M8 5v14l11-7z")); }
    playBtn.onclick = function () {
      if (audio.paused) { audio.play(); playing = true; } else { audio.pause(); playing = false; }
      setPlay();
    };
    audio.onplay = function () { playing = true; setPlay(); };
    audio.onpause = function () { playing = false; setPlay(); };
    audio.onended = function () { playing = false; setPlay(); };
    audio.onloadedmetadata = function () { tot.textContent = fmtTime(audio.duration); };
    audio.ontimeupdate = function () {
      cur.textContent = fmtTime(audio.currentTime);
      if (audio.duration) seek.value = (audio.currentTime / audio.duration) * 100;
    };
    seek.oninput = function () { if (audio.duration) audio.currentTime = (seek.value / 100) * audio.duration; };
    vol.oninput = function () { audio.volume = Number(vol.value); };
    volBtn.onclick = function () {
      audio.muted = !audio.muted;
      volBtn.replaceChildren(svg(audio.muted ? "M11 5L6 9H2v6h4l5 4V5zM23 9l-6 6M17 9l6 6" : "M11 5L6 9H2v6h4l5 4V5zM15.54 8.46a5 5 0 0 1 0 7.07"));
    };

    var wrap = el("div", { class: "ap" }, [
      el("div", { class: "ap-name" }, [name || "Áudio"]),
      audio,
      el("div", { class: "ap-controls" }, [playBtn, cur, seek, tot, volBtn, vol])
    ]);
    return wrap;
  }

  function viewer(file) {
    var id = file.id, name = file.name || "Arquivo", type = file.type || "", url = file.url, ct = file.ct || type;
    var isI = isImg(ct, name), isV = isVideo(ct, name), isA = isAudio(ct, name), isP = isPdf(ct, name), isT = isText(ct, name);

    var body = el("div", { class: "viewer-body" });
    if (isI) body.appendChild(el("div", { class: "viewer-img" }, [el("img", { src: url, alt: name })]));
    else if (isV) body.appendChild(el("div", { class: "viewer-video" }, [el("video", { src: url, controls: "controls", autoplay: "", playsinline: "" })]));
    else if (isA) body.appendChild(audioPlayer(url, name));
    else if (isP) body.appendChild(el("div", { class: "viewer-pdf" }, [el("iframe", { src: url, title: name })]));
    else if (isT) {
      var pre = el("pre", {}, ["Carregando..."]);
      body.appendChild(el("div", { class: "viewer-text" }, [pre]));
      fetch(url).then(function (r) { return r.text(); }).then(function (t) {
        pre.textContent = t.slice(0, 200000);
      }).catch(function () { pre.textContent = "Erro ao carregar texto."; });
    } else {
      body.appendChild(el("div", { class: "viewer-noprev" }, [
        el("p", {}, ["Pré-visualização não disponível."]),
        el("a", { class: "btn pri", href: streamUrl(id, true) }, ["Baixar arquivo"])
      ]));
    }

    var top = el("div", { class: "viewer-top" }, [
      el("div", { class: "viewer-title", title: name }, [name]),
      el("div", { class: "viewer-actions" }, [
        el("a", { class: "ibtn", href: streamUrl(id, true), title: "Baixar" }, [svg("M12 4v12M7 11l5 5 5-5M4 20h16")]),
        el("button", { class: "ibtn", type: "button", title: "Nova aba", onclick: function () { if (url) window.open(url, "_blank"); } }, [svg("M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14L21 3")])
      ])
    ]);

    return el("div", { style: "display:flex;flex-direction:column;height:100%" }, [top, body]);
  }

  function folderList(files) {
    if (!files || !files.length) {
      return el("div", { class: "viewer-noprev" }, [el("p", {}, ["Pasta vazia."])]);
    }
    var list = el("div", { class: "folder-list" });
    files.forEach(function (f) {
      var btn = el("button", { class: "folder-item", type: "button" }, [
        el("span", { class: "fi-ic" }, ["📄"]),
        el("span", { class: "fi-nm" }, [f.name || "arquivo"])
      ]);
      btn.onclick = function () {
        var url = streamUrl(f.id);
        root.replaceChildren(viewer({ id: f.id, name: f.name, type: f.type, url: url, ct: f.type }));
      };
      list.appendChild(btn);
    });
    return list;
  }

  async function start() {
    if (P.isFolder) {
      var api = P.share
        ? "/api/workspace/public/" + encodeURIComponent(P.share)
        : "/api/workspace/view/" + encodeURIComponent(P.id) + "?tokenid=" + encodeURIComponent(P.token || "") + "&type=file";
      try {
        var r = await fetch(api);
        if (!r.ok) { root.replaceChildren(el("div", { class: "viewer-noprev" }, [el("p", {}, ["Acesso negado."])])); return; }
        var data = await r.json();
        root.replaceChildren(folderList(data.files || []));
      } catch (e) {
        root.replaceChildren(el("div", { class: "viewer-noprev" }, [el("p", {}, ["Erro ao carregar."])]));
      }
    } else {
      var url = streamUrl(P.id);
      root.replaceChildren(viewer({ id: P.id, name: P.name, type: P.type, url: url, ct: P.ct }));
    }
  }

  start();
})();
</script>
</body>
</html>`;
}