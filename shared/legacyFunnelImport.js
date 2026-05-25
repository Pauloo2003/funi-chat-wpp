/**
 * Converte export JSON de extensões de funil (formato com funnels + objectsList)
 * para o formato local { steps: [...] }.
 */

export function isExtensionBackup(data) {
  return Boolean(
    data &&
    typeof data === "object" &&
    (data.type === "partial" ||
      (Array.isArray(data.funnels) && Array.isArray(data.objectsList)))
  );
}

export function listExtensionFunnels(data) {
  if (!isExtensionBackup(data)) return [];
  return (data.funnels || []).map((f, index) => ({
    index,
    id: f.id,
    name: f.name || `Funil ${index + 1}`,
    itemCount: f.itemsSequence?.length || 0
  }));
}

export function normalizeImportedFunnel(raw, options = {}) {
  let data = raw;
  if (typeof data === "string") {
    data = JSON.parse(data);
  }

  if (isExtensionBackup(data)) {
    const index = Number.isInteger(options.funnelIndex) ? options.funnelIndex : 0;
    const funnel = data.funnels?.[index];
    if (!funnel) {
      throw new Error("Nenhum funil encontrado no arquivo de backup");
    }
    const objectsById = buildObjectsMap(data);
    return {
      name: funnel.name || "Funil importado",
      definition: convertItemsSequence(funnel.itemsSequence || [], objectsById),
      source: "extension-backup",
      funnelCount: data.funnels.length,
      funnelIndex: index
    };
  }

  if (data?.itemsSequence && Array.isArray(data.itemsSequence)) {
    const objectsById = buildObjectsMap(data);
    return {
      name: data.name || "Funil importado",
      definition: convertItemsSequence(data.itemsSequence, objectsById),
      source: "extension-funnel"
    };
  }

  if (data?.steps && Array.isArray(data.steps)) {
    return {
      name: data.name || null,
      definition: { steps: data.steps },
      source: "native"
    };
  }

  if (Array.isArray(data)) {
    if (isItemsSequence(data)) {
      return {
        name: null,
        definition: convertItemsSequence(data, new Map()),
        source: "extension-sequence"
      };
    }
    if (data[0]?.type && data[0]?.id !== undefined) {
      return { name: null, definition: { steps: data }, source: "native-array" };
    }
  }

  throw new Error(
    "Formato JSON nao reconhecido. Use o backup completo (funnels + objectsList) ou JSON com { steps: [...] }."
  );
}

function buildObjectsMap(data) {
  const map = new Map();
  for (const obj of data.objectsList || []) {
    if (obj?.id) map.set(obj.id, obj);
  }
  return map;
}

function isItemsSequence(arr) {
  if (!arr.length) return false;
  const first = arr[0];
  return Boolean(first?.itemId && first?.type);
}

function isItemsSequenceItem(item) {
  return Boolean(item?.itemId && item?.type);
}

function convertItemsSequence(sequence, objectsById) {
  const steps = [];
  let nextId = 1;

  const push = (step) => {
    steps.push({ ...step, id: nextId++ });
  };

  for (const item of sequence) {
    if (!isItemsSequenceItem(item)) continue;

    const delayMs = Number(item.delayBeforeSend || 0);
    if (delayMs > 0) {
      push({ type: "delay", minMs: delayMs, maxMs: delayMs });
    }

    const payload = objectsById.get(item.itemId);
    const content = payload?.data ?? "";

    switch (item.type) {
      case "message":
      case "text": {
        const text = extractTextContent(content);
        if (text) push({ type: "message", text });
        break;
      }
      case "audio": {
        const url = extractMediaUrl(content);
        if (url) push({ type: "audio", url });
        else push({ type: "message", text: `[Audio sem dados: ${payload?.name || item.itemId}]` });
        break;
      }
      case "media":
      case "image": {
        const url = extractMediaUrl(content);
        if (url && isVideoDataUrl(url)) {
          push({
            type: "message",
            text: `[Video importado — substitua por URL de imagem ou envie manualmente: ${payload?.name || ""}]`.trim()
          });
        } else if (url) {
          push({ type: "image", url, caption: payload?.name || "" });
        }
        break;
      }
      case "document":
      case "doc": {
        const url = extractMediaUrl(content);
        if (url) {
          push({ type: "message", text: `[Documento] ${payload?.name || ""} ${url.slice(0, 80)}...`.trim() });
        } else {
          push({ type: "message", text: `[Documento: ${payload?.name || item.itemId}]` });
        }
        break;
      }
      default:
        break;
    }
  }

  if (!steps.length) {
    throw new Error(
      "Nenhum passo convertido. O backup precisa incluir objectsList com textos e audios."
    );
  }

  return { steps };
}

function extractTextContent(content) {
  if (!content || typeof content !== "string") return "";
  if (content.startsWith("data:")) return "";
  return content.trim();
}

function extractMediaUrl(content) {
  if (!content || typeof content !== "string") return "";
  if (content.startsWith("data:")) return content;
  if (content.startsWith("http://") || content.startsWith("https://")) return content;
  return "";
}

function isVideoDataUrl(url) {
  return /^data:video\//i.test(url);
}
