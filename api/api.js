
export default function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({
      error: "Método não permitido"
    });
  }

  const device = req.body || {};

  return res.status(200).json({
    success: true,
    device: {
      ip: req.headers["x-forwarded-for"]?.split(",")[0] || null,
      userAgent: req.headers["user-agent"] || null,
      idioma: req.headers["accept-language"] || null,
      modelo: device.modelo || null,
      fabricante: device.fabricante || null,
      fingerprint: device.fingerprint || null,
      navegador: device.navegador || {},
      tela: device.tela || {},
      timestamp: new Date().toISOString()
    }
  });
}
