(function () {
  "use strict";

  var root = document.getElementById("root");
  if (!root) return;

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
    function setPlay() {
      playBtn.replaceChildren(svg(playing ? "M6 5h4v14H6zM14 5h4v14h-4z" : "M8 5v14l11-7z"));
    }
    playBtn.onclick = function () {
      if (audio.paused) { audio.play(); playing = true; }
      else { audio.pause(); playing = false; }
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
    seek.oninput = function () {
      if (audio.duration) audio.currentTime = (seek.value / 100) * audio.duration;
    };
    vol.oninput = function () { audio.volume = Number(vol.value); };
    volBtn.onclick = function () {
      audio.muted = !audio.muted;
      volBtn.replaceChildren(svg(audio.muted
        ? "M11 5L6 9H2v6h4l5 4V5zM23 9l-6 6M17 9l6 6"
        : "M11 5L6 9H2v6h4l5 4V5zM15.54 8.46a5 5 0 0 1 0 7.07"));
    };

    return el("div", { class: "ap" }, [
      el("div", { class: "ap-name" }, [name || "Áudio"]),
      audio,
      el("div", { class: "ap-controls" }, [playBtn, cur, seek, tot, volBtn, vol])
    ]);
  }

  // ⭐ URL do botão "Salvar no Workspace"
  function saveUrl() {
    var u = "https://kloewa.ooguy.com/workspace/?id=" + encodeURIComponent(P.id) +
      "&owner=" + encodeURIComponent(P.owner || "") +
      "&type=" + encodeURIComponent(P.type || "file");
    if (P.name) u += "&name=" + encodeURIComponent(P.name);
    return u;
  }

  function viewer(file) {
    var id = file.id;
    var name = file.name || "Arquivo";
    var type = file.type || "";
    var url = file.url;
    var ct = file.ct || type;

    var isI = isImg(ct, name);
    var isV = isVideo(ct, name);
    var isA = isAudio(ct, name);
    var isP = isPdf(ct, name);
    var isT = isText(ct, name);

    var body = el("div", { class: "viewer-body" });

    if (isI) {
      body.appendChild(el("div", { class: "viewer-img" }, [
        el("img", { src: url, alt: name })
      ]));
    } else if (isV) {
      body.appendChild(el("div", { class: "viewer-video" }, [
        el("video", { src: url, controls: "controls", autoplay: "", playsinline: "" })
      ]));
    } else if (isA) {
      body.appendChild(audioPlayer(url, name));
    } else if (isP) {
      body.appendChild(el("div", { class: "viewer-pdf" }, [
        el("iframe", { src: url, title: name })
      ]));
    } else if (isT) {
      var pre = el("pre", {}, ["Carregando..."]);
      body.appendChild(el("div", { class: "viewer-text" }, [pre]));
      fetch(url).then(function (r) { return r.text(); }).then(function (t) {
        pre.textContent = t.slice(0, 200000);
      }).catch(function () {
        pre.textContent = "Erro ao carregar texto.";
      });
    } else {
      body.appendChild(el("div", { class: "viewer-noprev" }, [
        el("p", {}, ["Pré-visualização não disponível."]),
        el("a", { class: "btn pri", href: streamUrl(id, true) }, ["Baixar arquivo"])
      ]));
    }

    var top = el("div", { class: "viewer-top" }, [
      el("div", { class: "viewer-title", title: name }, [name]),
      el("div", { class: "viewer-actions" }, [
        el("a", {
          class: "btn pri",
          href: saveUrl(),
          title: "Salvar no Workspace",
          style: "padding:8px 14px;font-size:0.8rem"
        }, ["Salvar no Workspace"]),
        el("a", { class: "ibtn", href: streamUrl(id, true), title: "Baixar" }, [
          svg("M12 4v12M7 11l5 5 5-5M4 20h16")
        ]),
        el("button", {
          class: "ibtn", type: "button", title: "Nova aba",
          onclick: function () { if (url) window.open(url, "_blank"); }
        }, [
          svg("M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14L21 3")
        ])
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
        root.replaceChildren(viewer({
          id: f.id, name: f.name, type: f.type, url: url, ct: f.type
        }));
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
        if (!r.ok) {
          root.replaceChildren(el("div", { class: "viewer-noprev" }, [el("p", {}, ["Acesso negado."])]));
          return;
        }
        var data = await r.json();
        root.replaceChildren(folderList(data.files || []));
      } catch (e) {
        root.replaceChildren(el("div", { class: "viewer-noprev" }, [el("p", {}, ["Erro ao carregar."])]));
      }
    } else {
      var url = streamUrl(P.id);
      root.replaceChildren(viewer({
        id: P.id, name: P.name, type: P.type, url: url, ct: P.ct
      }));
    }
  }

  start();
})();
