// api/stream.js
export default async function handler(req, res) {
  const { id, token, share, download } = req.query;
  const WORKER = "https://proud-flower-677b.braatzjunioralexandre5.workers.dev";

  if (!share && !id) return res.status(400).send("ID ou share obrigatório.");

  // ⭐ Se tem share, usa a rota pública do Worker (sem token)
  const workerUrl = share
    ? `${WORKER}/api/workspace/public/${encodeURIComponent(share)}`
    : `${WORKER}/api/workspace/view/${encodeURIComponent(id)}?tokenid=${encodeURIComponent(token || "")}&download=${download === "true" ? "true" : "false"}`;

  try {
    const response = await fetch(workerUrl);
    if (!response.ok) {
      const txt = await response.text().catch(() => "");
      return res.status(response.status).send(txt || "Erro no acesso.");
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
    return res.status(500).send("Erro interno.");
  }
}