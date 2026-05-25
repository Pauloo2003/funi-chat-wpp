import crypto from "crypto";
import fs from "fs";
import path from "path";
import { env } from "../config/env.js";
import { logger } from "../config/logger.js";
import { mediaRepository } from "../repositories/media.repository.js";

const MIME_EXT = {
  "audio/ogg": ".ogg",
  "audio/ogg; codecs=opus": ".ogg",
  "audio/mpeg": ".mp3",
  "audio/mp4": ".m4a",
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "video/mp4": ".mp4",
  "application/pdf": ".pdf"
};

function ensureDir(dir) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function storageRoot() {
  const root = path.resolve(env.mediaStorageDir);
  ensureDir(root);
  return root;
}

function extensionForMime(mimeType, fallbackType) {
  const base = (mimeType || "").split(";")[0].trim().toLowerCase();
  if (MIME_EXT[base]) return MIME_EXT[base];
  if (MIME_EXT[mimeType]) return MIME_EXT[mimeType];
  if (fallbackType === "audio") return ".ogg";
  if (fallbackType === "image") return ".jpg";
  if (fallbackType === "video") return ".mp4";
  return ".bin";
}

function parseDataUrl(dataUrl) {
  const match = String(dataUrl).match(/^data:([^;]+);base64,(.+)$/);
  if (!match) throw new Error("Data URL de midia invalida");
  return {
    mimeType: match[1],
    buffer: Buffer.from(match[2], "base64")
  };
}

function inferTypeFromMime(mimeType, fallback = "document") {
  const base = (mimeType || "").split(";")[0].trim().toLowerCase();
  if (base.startsWith("audio/")) return "audio";
  if (base.startsWith("image/")) return "image";
  if (base.startsWith("video/")) return "video";
  return fallback;
}

export const mediaService = {
  storageRoot,

  getAbsolutePath(media) {
    return path.join(storageRoot(), media.filePath);
  },

  toPublicMeta(media) {
    return {
      id: media.id,
      name: media.name,
      type: media.type,
      mimeType: media.mimeType,
      size: media.size,
      sourceId: media.sourceId,
      createdAt: media.createdAt,
      playUrl: `/api/media/${media.id}/file`
    };
  },

  list: async (filters) => {
    const rows = await mediaRepository.list(filters);
    return rows.map((row) => mediaService.toPublicMeta(row));
  },

  findById: (id) => mediaRepository.findById(id),

  async createFromDataUrl({ name, type, dataUrl, sourceId }) {
    if (sourceId) {
      const existing = await mediaRepository.findBySourceId(sourceId);
      if (existing) return existing;
    }

    const { mimeType, buffer } = parseDataUrl(dataUrl);
    const resolvedType = type || inferTypeFromMime(mimeType);
    const ext = extensionForMime(mimeType, resolvedType);
    const folder = path.join(resolvedType);
    ensureDir(path.join(storageRoot(), folder));

    const fileName = `${crypto.randomUUID()}${ext}`;
    const filePath = path.join(folder, fileName).replace(/\\/g, "/");
    const absolute = path.join(storageRoot(), filePath);
    fs.writeFileSync(absolute, buffer);

    return mediaRepository.create({
      name: name || null,
      type: resolvedType,
      mimeType,
      filePath,
      size: buffer.length,
      sourceId: sourceId || null
    });
  },

  async createFromBuffer({ name, type, mimeType, buffer, sourceId }) {
    if (sourceId) {
      const existing = await mediaRepository.findBySourceId(sourceId);
      if (existing) return existing;
    }

    const resolvedType = type || inferTypeFromMime(mimeType);
    const ext = extensionForMime(mimeType, resolvedType);
    const folder = path.join(resolvedType);
    ensureDir(path.join(storageRoot(), folder));

    const fileName = `${crypto.randomUUID()}${ext}`;
    const filePath = path.join(folder, fileName).replace(/\\/g, "/");
    fs.writeFileSync(path.join(storageRoot(), filePath), buffer);

    return mediaRepository.create({
      name: name || null,
      type: resolvedType,
      mimeType,
      filePath,
      size: buffer.length,
      sourceId: sourceId || null
    });
  },

  async remove(id) {
    const media = await mediaRepository.findById(id);
    if (!media) return null;

    const absolute = mediaService.getAbsolutePath(media);
    if (fs.existsSync(absolute)) {
      fs.unlinkSync(absolute);
    }

    await mediaRepository.remove(id);
    return media;
  }
};

const MEDIA_STEP_TYPES = new Set(["audio", "image"]);

export async function ingestMediaInDefinition(definition, options = {}) {
  const steps = Array.isArray(definition?.steps) ? definition.steps : [];
  let changed = false;
  const sourceId = options.sourceId;

  for (const step of steps) {
    if (!MEDIA_STEP_TYPES.has(step.type)) continue;

    if (step.mediaId) continue;

    if (step.url && step.url.startsWith("data:")) {
      const media = await mediaService.createFromDataUrl({
        name: step.label || step.name || `${step.type}-${step.id}`,
        type: step.type,
        dataUrl: step.url,
        sourceId: sourceId ? `${sourceId}:${step.id}` : null
      });
      step.mediaId = media.id;
      delete step.url;
      changed = true;
      continue;
    }

    if (step.url && (step.url.startsWith("http://") || step.url.startsWith("https://"))) {
      continue;
    }
  }

  return { definition: { ...definition, steps }, changed };
}

export async function migrateAllFunnelsMedia() {
  const { prisma } = await import("../db/prisma.js");
  const funnels = await prisma.funnel.findMany();
  let updated = 0;
  let assets = 0;

  for (const funnel of funnels) {
    let definition;
    try {
      definition = JSON.parse(funnel.definition);
    } catch {
      continue;
    }

    const { definition: next, changed } = await ingestMediaInDefinition(definition);
    if (!changed) continue;

    await prisma.funnel.update({
      where: { id: funnel.id },
      data: { definition: JSON.stringify(next) }
    });
    updated += 1;
    assets += next.steps.filter((s) => s.mediaId).length;
  }

  logger.info(`Migracao de midia: ${updated} funil(is) atualizado(s)`);
  return { funnelsUpdated: updated, assetsReferenced: assets };
}

export async function resolveStepMediaSource(step) {
  if (step.mediaId) {
    const media = await mediaRepository.findById(step.mediaId);
    if (!media) throw new Error(`Midia #${step.mediaId} nao encontrada`);
    return {
      kind: "file",
      path: mediaService.getAbsolutePath(media),
      mimeType: media.mimeType,
      media
    };
  }

  if (step.url) {
    return { kind: "url", url: step.url };
  }

  throw new Error(`Passo ${step.type} sem url ou mediaId`);
}
