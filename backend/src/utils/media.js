import fs from "fs";

export async function loadMediaFromUrl(url) {
  if (!url || typeof url !== "string") {
    throw new Error("URL de midia invalida");
  }

  if (url.startsWith("data:")) {
    const match = url.match(/^data:([^;]+);base64,(.+)$/);
    if (!match) throw new Error("Data URL de midia invalida");
    return {
      buffer: Buffer.from(match[2], "base64"),
      mimetype: match[1]
    };
  }

  if (!url.startsWith("http://") && !url.startsWith("https://")) {
    if (!fs.existsSync(url)) {
      throw new Error(`Arquivo de midia nao encontrado: ${url}`);
    }
    const buffer = fs.readFileSync(url);
    const ext = url.split(".").pop()?.toLowerCase();
    const mimeByExt = {
      ogg: "audio/ogg",
      mp3: "audio/mpeg",
      m4a: "audio/mp4",
      jpg: "image/jpeg",
      jpeg: "image/jpeg",
      png: "image/png",
      webp: "image/webp",
      mp4: "video/mp4",
      pdf: "application/pdf"
    };
    return {
      buffer,
      mimetype: mimeByExt[ext] || "application/octet-stream"
    };
  }

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Falha ao baixar midia (${response.status})`);
  }

  const buffer = Buffer.from(await response.arrayBuffer());
  const mimetype = response.headers.get("content-type") || "application/octet-stream";
  return { buffer, mimetype };
}

export async function loadMediaFromSource(source) {
  if (source.kind === "file") {
    const { buffer, mimetype } = await loadMediaFromUrl(source.path);
    return { buffer, mimetype: source.mimeType || mimetype };
  }
  return loadMediaFromUrl(source.url);
}
