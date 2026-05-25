import fs from "fs";
import path from "path";
import { mediaService, migrateAllFunnelsMedia } from "../services/media.service.js";

export const mediaController = {
  list: async (req, res, next) => {
    try {
      const type = req.query.type || undefined;
      const data = await mediaService.list({ type });
      res.json(data);
    } catch (error) {
      next(error);
    }
  },

  getFile: async (req, res, next) => {
    try {
      const id = Number(req.params.id);
      const media = await mediaService.findById(id);
      if (!media) {
        return res.status(404).json({ message: "Midia nao encontrada" });
      }

      const absolute = mediaService.getAbsolutePath(media);
      if (!fs.existsSync(absolute)) {
        return res.status(404).json({ message: "Arquivo de midia ausente no disco" });
      }

      res.setHeader("Content-Type", media.mimeType);
      res.setHeader("Accept-Ranges", "bytes");
      res.sendFile(path.resolve(absolute));
    } catch (error) {
      next(error);
    }
  },

  migrateFromFunnels: async (_req, res, next) => {
    try {
      const result = await migrateAllFunnelsMedia();
      const list = await mediaService.list();
      res.json({
        ok: true,
        message: "Midias extraidas dos funis para a biblioteca",
        ...result,
        totalInLibrary: list.length
      });
    } catch (error) {
      next(error);
    }
  },

  remove: async (req, res, next) => {
    try {
      const id = Number(req.params.id);
      const removed = await mediaService.remove(id);
      if (!removed) {
        return res.status(404).json({ message: "Midia nao encontrada" });
      }
      res.json({ ok: true, id });
    } catch (error) {
      next(error);
    }
  }
};
