
export default function handler(req, res) {
  const headers = req.headers;

  const device = {
    ip: headers["x-forwarded-for"]?.split(",")[0] || null,

    userAgent: headers["user-agent"] || null,

    idioma: headers["accept-language"] || null,

    navegador: {
      clientHints: {
        platform: headers["sec-ch-ua-platform"] || null,
        mobile: headers["sec-ch-ua-mobile"] || null,
        browser: headers["sec-ch-ua"] || null
      }
    },

    conexao: {
      encoding: headers["accept-encoding"] || null,
      tipo: headers["content-type"] || null
    },

    servidor: {
      host: headers["host"] || null,
      protocolo: headers["x-forwarded-proto"] || null
    },

    timestamp: new Date().toISOString()
  };

  res.setHeader("Content-Type", "application/json");
  res.setHeader("Access-Control-Allow-Origin", "*");

  return res.status(200).json({
    success: true,
    device
  });
}
