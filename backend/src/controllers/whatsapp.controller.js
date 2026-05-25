import { whatsappService } from "../services/whatsapp.service.js";

export const whatsappController = {
  status: async (_req, res) => {
    res.json(whatsappService.getStatus());
  },

  qr: async (_req, res) => {
    res.set("Cache-Control", "no-store");
    const qr = await whatsappService.getQrDataUrl();
    res.json({ qr, ...whatsappService.getStatus() });
  },

  reset: async (_req, res, next) => {
    try {
      await whatsappService.resetSession();
      res.set("Cache-Control", "no-store");
      const qr = await whatsappService.getQrDataUrl();
      res.json({ ok: true, qr, ...whatsappService.getStatus() });
    } catch (error) {
      next(error);
    }
  },

  sendText: async (req, res, next) => {
    try {
      const { phone, text } = req.body;
      if (!phone || !text) {
        return res.status(400).json({ message: "phone e text sao obrigatorios" });
      }

      const result = await whatsappService.sendText(phone, text);
      res.json({ ok: true, messageId: result?.key?.id });
    } catch (error) {
      next(error);
    }
  },

  sendAudio: async (req, res, next) => {
    try {
      const { phone, url } = req.body;
      if (!phone || !url) {
        return res.status(400).json({ message: "phone e url sao obrigatorios" });
      }

      const result = await whatsappService.sendAudio(phone, url);
      res.json({ ok: true, messageId: result?.key?.id });
    } catch (error) {
      next(error);
    }
  },

  sendImage: async (req, res, next) => {
    try {
      const { phone, url, caption } = req.body;
      if (!phone || !url) {
        return res.status(400).json({ message: "phone e url sao obrigatorios" });
      }

      const result = await whatsappService.sendImage(phone, url, caption || "");
      res.json({ ok: true, messageId: result?.key?.id });
    } catch (error) {
      next(error);
    }
  }
};
