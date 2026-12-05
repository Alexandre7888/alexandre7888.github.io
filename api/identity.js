export default async function handler(req, res) {
  // CORS
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");

  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "GET" && req.method !== "POST") {
    return res.status(405).json({ erro: "Método não permitido." });
  }

  // ⭐ Pega a URL completa direto das propriedades
  const API_URL = process.env.URL;

  if (!API_URL) {
    return res.status(500).json({ success: false, erro: "A variável URL não está configurada." });
  }

  const h = req.headers;
  const ua = h["user-agent"] || "";

  // Extrai os dados do dispositivo
  const androidModel = ua.match(/Android[^;]*;\s*([^;)]+)/i);
  const deviceInfo = {
    ip: h["x-forwarded-for"]?.split(",")[0] || h["x-real-ip"] || null,
    modelo: androidModel?.[1]?.trim() || null,
    userAgent: ua,
    sistema: {
      android: /Android/i.test(ua),
      ios: /iPhone|iPad|iPod/i.test(ua),
      windows: /Windows/i.test(ua),
      mac: /Macintosh/i.test(ua),
      linux: /Linux/i.test(ua)
    },
    navegador: {
      chrome: /Chrome/i.test(ua),
      firefox: /Firefox/i.test(ua),
      safari: /Safari/i.test(ua),
      edge: /Edg/i.test(ua)
    },
    headers: {
      idioma: h["accept-language"] || null,
      plataforma: h["sec-ch-ua-platform"] || null,
      mobile: h["sec-ch-ua-mobile"] || null
    }
  };

  // ============================================
  // SE FOR GET: Pega o tokenid da URL
  // ============================================
  if (req.method === "GET") {
    const tokenid = req.query.tokenid;
    if (!tokenid) {
      return res.status(400).json({ success: false, erro: "tokenid obrigatório na URL." });
    }

    const payloadFinal = {
      tokenid: tokenid,
      deviceToken: req.query.deviceToken || null,
      sessionId: req.query.sessionId || null,
      pageUrl: req.query.pageUrl || null,
      pageTitle: req.query.pageTitle || null,
      contextText: req.query.contextText || null,
      timeOnPage: parseInt(req.query.timeOnPage || 0, 10),
      scrollY: parseInt(req.query.scrollY || 0, 10),
      clicks: [],
      consent: {
        analitico: req.query.analitico !== "false",
        contexto: req.query.contexto !== "false"
      },
      deviceInfo
    };

    try {
      const r = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payloadFinal)
      });
      const data = await r.json();
      return res.status(200).json(data);
    } catch (e) {
      return res.status(500).json({ success: false, erro: "Erro ao repassar os dados." });
    }
  }

  // ============================================
  // SE FOR POST: Pega do body (vem do SDK)
  // ============================================
  const body = req.body || {};
  if (!body.deviceToken && !body.tokenid) {
    return res.status(400).json({ success: false, erro: "deviceToken ou tokenid obrigatório." });
  }

  const payloadFinal = {
    ...body,
    deviceInfo
  };

  try {
    const r = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payloadFinal)
    });
    const data = await r.json();
    return res.status(200).json(data);
  } catch (e) {
    console.error("Erro ao repassar os dados:", e);
    return res.status(500).json({ success: false, erro: "Erro no processamento." });
  }
}
