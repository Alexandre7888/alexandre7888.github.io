import React, { useEffect, useRef, useState, useCallback } from "react";
import { createRoot } from "react-dom/client";

const fmtTime = s => { if (!isFinite(s) || s < 0) s = 0; return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`; };
const isImg = (t, n) => /^image\//.test(t || "") || /\.(png|jpe?g|gif|webp|svg|bmp)$/i.test(n || "");
const isVideo = (t, n) => /^video\//.test(t || "") || /\.(mp4|webm|mov|m4v|ogv)$/i.test(n || "");
const isAudio = (t, n) => /^audio\//.test(t || "") || /\.(mp3|wav|ogg|m4a|aac|flac)$/i.test(n || "");
const isPdf = (t, n) => /pdf/.test(t || "") || /\.pdf$/i.test(n || "");
const isText = (t, n) => /^text\//.test(t || "") || /\.(txt|md|csv|json|log|xml|html|css|js|ts)$/i.test(n || "");

const streamUrl = (id, token, dl, share) => {
  if (share) return `/api?action=stream&share=${encodeURIComponent(share)}&id=${encodeURIComponent(id)}&type=file${dl ? "&download=true" : ""}`;
  return `/api?action=stream&id=${encodeURIComponent(id)}&token=${encodeURIComponent(token || "")}${dl ? "&download=true" : ""}`;
};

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

function Viewer({ file, onClose }) {
  const { id, name, type, url, token, share } = file;
  const [text, setText] = useState(null);
  useEffect(() => {
    if (isText(type, name) && url) {
      fetch(url).then(r => r.text()).then(t => setText(t.slice(0, 200000))).catch(() => setText(""));
    }
  }, [url, type, name]);
  const isI = isImg(type, name), isV = isVideo(type, name), isA = isAudio(type, name), isP = isPdf(type, name), isT = isText(type, name);
  return (
    <div className="viewer-ov">
      <div className="viewer-top">
        <div className="viewer-title">{name}</div>
        <div className="viewer-actions">
          <a className="ibtn" href={streamUrl(id, token, true, share)} title="Baixar"><svg viewBox="0 0 24 24"><path d="M12 4v12M7 11l5 5 5-5M4 20h16" /></svg></a>
          <button className="ibtn" onClick={() => url && window.open(url, "_blank")} title="Nova aba"><svg viewBox="0 0 24 24"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14L21 3" /></svg></button>
          {onClose && <button className="ibtn" onClick={onClose} title="Fechar"><svg viewBox="0 0 24 24"><path d="M18 6L6 18M6 6l12 12" /></svg></button>}
        </div>
      </div>
      <div className="viewer-body">
        {isI && <div className="viewer-img"><img src={url} alt={name} /></div>}
        {isV && <div className="viewer-video"><video src={url} controls autoPlay playsInline /></div>}
        {isA && <AudioPlayer src={url} name={name} />}
        {isP && <div className="viewer-pdf"><iframe src={url} title={name} /></div>}
        {isT && <div className="viewer-text"><pre>{text ?? "Carregando..."}</pre></div>}
        {!isI && !isV && !isA && !isP && !isT && (
          <div className="viewer-noprev"><p>Pré-visualização não disponível.</p><a className="btn pri" href={streamUrl(id, token, true, share)}>Baixar</a></div>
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

function App({ id, token, type, name, share, isFolder }) {
  const [files, setFiles] = useState([]);
  const [viewer, setViewer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function load() {
      try {
        if (isFolder) {
          const api = share
            ? `/api/workspace/public/${encodeURIComponent(share)}`
            : `/api/workspace/view/${encodeURIComponent(id)}?tokenid=${encodeURIComponent(token || "")}&type=file`;
          const r = await fetch(api);
          if (!r.ok) { setError("Acesso negado."); setLoading(false); return; }
          const data = await r.json();
          setFiles(data.files || []);
          setLoading(false);
        } else {
          const url = streamUrl(id, token, false, share);
          setViewer({ id, name, type, url, token, share });
          setLoading(false);
        }
      } catch { setError("Erro ao carregar."); setLoading(false); }
    }
    load();
  }, [id, token, type, name, share, isFolder]);

  const openFile = useCallback((f) => {
    const url = streamUrl(f.id, token, false, share);
    setViewer({ id: f.id, name: f.name, type: f.type, url, token, share });
  }, [token, share]);

  if (loading) return <div className="viewer-noprev"><p>Carregando...</p></div>;
  if (error) return <div className="viewer-noprev"><p>{error}</p></div>;
  return viewer ? <Viewer file={viewer} onClose={() => setViewer(null)} /> : <FolderList files={files} onOpen={openFile} />;
}

export { App, Viewer, AudioPlayer, FolderList };
export default App;