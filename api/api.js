
export default function handler(req, res) {
  const h = req.headers;

  const ua = h["user-agent"] || "";

  const androidModel = ua.match(/Android[^;]*;\s*([^;)]+)/i);

  const device = {
    ip: h["x-forwarded-for"]?.split(",")[0] || null,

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
      mobile: h["sec-ch-ua-mobile"] || null,
      clientHints: h["sec-ch-ua"] || null,
      encoding: h["accept-encoding"] || null
    },

    fingerprint: null,

    timestamp: new Date().toISOString()
  };

  return res.status(200).json({
    success: true,
    device
  });
}
