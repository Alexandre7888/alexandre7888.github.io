export default async function handler(req, res) {
  // Configuração de CORS para o SDK poder chamar
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "POST") return res.status(405).json({ erro: "Método não permitido." });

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

  // Recebe os dados do SDK
  const body = req.body || {};
  if (!body.deviceToken) {
    return res.status(400).json({ success: false, erro: "deviceToken obrigatório." });
  }

  // Junta tudo e envia para o Worker
  const payloadFinal = {
    ...body,
    deviceInfo
  };

  try {
    const workerRes = await fetch("https://proud-flower-677b.braatzjunioralexandre5.workers.dev/api/identity", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payloadFinal)
    });

    const data = await workerRes.json();
    return res.status(200).json(data);
  } catch (e) {
    console.error("Erro ao repassar para o Worker:", e);
    return res.status(500).json({ success: false, erro: "Erro no processamento." });
  }
}
