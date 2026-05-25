import makeWASocket, {
  DisconnectReason,
  fetchLatestBaileysVersion,
  useMultiFileAuthState
} from "@whiskeysockets/baileys";
import { Boom } from "@hapi/boom";
import fs from "fs";
import path from "path";
import QRCode from "qrcode";
import pino from "pino";
import { env } from "../config/env.js";
import { logger } from "../config/logger.js";
import { leadService } from "./lead.service.js";
import { messageService } from "./message.service.js";
import { randomBetween, sleep } from "../utils/sleep.js";
import { normalizePhone } from "../utils/phone.js";
import { loadMediaFromUrl } from "../utils/media.js";

const assertConnected = (service) => {
  if (!service.sock || service.status !== "connected") {
    throw new Error("WhatsApp nao conectado. Abra QR Code e conecte de novo.");
  }
};

const parseIncomingMessage = (msg) => {
  if (msg.conversation) return { type: "text", text: msg.conversation };
  if (msg.extendedTextMessage?.text) {
    return { type: "text", text: msg.extendedTextMessage.text };
  }
  if (msg.imageMessage) {
    return { type: "image", text: msg.imageMessage.caption || "" };
  }
  if (msg.audioMessage) return { type: "audio", text: "" };
  if (msg.videoMessage) {
    return { type: "video", text: msg.videoMessage.caption || "" };
  }
  return { type: "unknown", text: "" };
};

class WhatsAppService {
  constructor() {
    this.sock = null;
    this.status = "disconnected";
    this.qr = null;
    this.lastConnectedAt = null;
    this.lastError = null;
    this.initializing = false;
    this.reconnectTimer = null;
  }

  getAuthFolder() {
    return path.resolve(process.cwd(), env.baileysAuthDir);
  }

  async clearAuth() {
    const authFolder = this.getAuthFolder();
    if (fs.existsSync(authFolder)) {
      fs.rmSync(authFolder, { recursive: true, force: true });
    }
  }

  async destroySocket() {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }

    if (!this.sock) return;

    try {
      this.sock.ev.removeAllListeners("connection.update");
      this.sock.ev.removeAllListeners("messages.upsert");
      this.sock.ev.removeAllListeners("creds.update");
    } catch {
      // ignore
    }

    try {
      await this.sock.end(undefined);
    } catch {
      // ignore
    }

    this.sock = null;
  }

  scheduleReconnect(delayMs = 3000) {
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.init().catch((err) => logger.error("Falha ao reconectar WhatsApp", err));
    }, delayMs);
  }

  async init() {
    if (this.initializing) return;
    this.initializing = true;

    try {
      await this.destroySocket();

      const authFolder = this.getAuthFolder();
      if (!fs.existsSync(authFolder)) {
        fs.mkdirSync(authFolder, { recursive: true });
      }

      const { state, saveCreds } = await useMultiFileAuthState(authFolder);
      const { version } = await fetchLatestBaileysVersion();

      this.status = "connecting";
      this.lastError = null;

      this.sock = makeWASocket({
        auth: state,
        version,
        logger: pino({ level: "silent" }),
        browser: ["FunilChat", "Chrome", "1.0.0"],
        syncFullHistory: false,
        markOnlineOnConnect: false
      });

      this.sock.ev.on("creds.update", saveCreds);

      this.sock.ev.on("connection.update", async (update) => {
          const { connection, qr, lastDisconnect } = update;

          if (qr) {
            this.status = "connecting";
            this.qr = qr;
            this.lastError = null;
            logger.info("QR Code atualizado");
          }

          if (connection === "open") {
            this.status = "connected";
            this.qr = null;
            this.lastConnectedAt = new Date();
            this.lastError = null;
            logger.info("WhatsApp conectado com sucesso");
          }

          if (connection === "close") {
            this.status = "disconnected";
            this.qr = null;

            const statusCode = new Boom(lastDisconnect?.error)?.output?.statusCode;
            const loggedOut = statusCode === DisconnectReason.loggedOut;
            const restartRequired = statusCode === DisconnectReason.restartRequired;
            const shouldReconnect = !loggedOut;

            this.lastError = lastDisconnect?.error?.message || "Conexao encerrada";

            logger.warn(
              `Conexao WhatsApp encerrada (code=${statusCode ?? "n/a"}). Reconnect=${shouldReconnect}`
            );

            await this.destroySocket();

            if (loggedOut) {
              await this.clearAuth();
              this.lastError = "Sessao expirada. Gere um novo QR Code.";
              this.scheduleReconnect(1500);
              return;
            }

            if (restartRequired) {
              this.scheduleReconnect(2000);
              return;
            }

            if (shouldReconnect) {
              this.scheduleReconnect(4000);
            }
          }
        });

        this.sock.ev.on("messages.upsert", async ({ messages, type }) => {
          if (type !== "notify") return;

          for (const item of messages) {
            if (item.key.fromMe) continue;
            if (!item.message) continue;

            const remoteJid = item.key.remoteJid || "";
            if (remoteJid.endsWith("@g.us") || remoteJid === "status@broadcast") continue;

            const phone = remoteJid.split("@")[0];
            if (!phone || phone.length > 15) continue;

            const parsed = parseIncomingMessage(item.message);
            const existingLead = await leadService.findByPhone(phone);

            if (!existingLead) {
              logger.info(`Mensagem ignorada (contato nao cadastrado): ${phone}`);
              continue;
            }

            if (existingLead.isPersonal) {
              logger.info(`Mensagem ignorada (contato pessoal): ${phone}`);
              continue;
            }

            await messageService.saveInbound({
              leadId: existingLead.id,
              type: parsed.type,
              text: parsed.text,
              messageId: item.key.id
            });

            logger.info(`Mensagem recebida de ${phone}`);

            const { funnelEngineService } = await import("./funnelEngine.service.js");
            await funnelEngineService.onInboundMessage(existingLead, parsed.text || "");
          }
        });
    } catch (error) {
      this.status = "disconnected";
      this.lastError = error.message || "Erro ao iniciar WhatsApp";
      logger.error("Erro ao iniciar WhatsApp", error);
      await this.destroySocket();
      this.scheduleReconnect(5000);
    } finally {
      this.initializing = false;
    }
  }

  async resetSession() {
    await this.destroySocket();
    await this.clearAuth();
    this.status = "disconnected";
    this.qr = null;
    this.lastError = null;
    await this.init();
  }

  async getQrDataUrl() {
    if (!this.qr) return null;
    return QRCode.toDataURL(this.qr);
  }

  getStatus() {
    return {
      status: this.status,
      connected: this.status === "connected",
      hasQr: Boolean(this.qr),
      lastConnectedAt: this.lastConnectedAt,
      lastError: this.lastError
    };
  }

  async simulateHumanDelay(jid, textLength = 10) {
    if (!this.sock) return;
    const typingBase = Math.min(3500, Math.max(700, textLength * 55));
    const typingMs = typingBase + randomBetween(200, 800);

    await this.sock.sendPresenceUpdate("composing", jid);
    await sleep(typingMs);
    await this.sock.sendPresenceUpdate("paused", jid);
    await sleep(randomBetween(env.defaultDelayMinMs, env.defaultDelayMaxMs));
  }

  async resolveJid(phone) {
    assertConnected(this);
    const normalized = normalizePhone(phone);
    const candidates = [
      `${normalized}@s.whatsapp.net`,
      normalized.startsWith("55") ? `${normalized.slice(2)}@s.whatsapp.net` : null
    ].filter(Boolean);

    for (const jid of candidates) {
      const [check] = await this.sock.onWhatsApp(jid);
      if (check?.exists) {
        return { jid: check.jid, phone: normalized };
      }
    }

    throw new Error(
      `O numero ${normalized} nao foi encontrado no WhatsApp. Confira DDI 55 (ex: 5511984102329).`
    );
  }

  async sendText(phone, text) {
    assertConnected(this);

    const { jid, phone: normalized } = await this.resolveJid(phone);
    const lead = await leadService.upsertByPhone({ phone: normalized });

    await this.simulateHumanDelay(jid, text?.length || 10);
    const response = await this.sock.sendMessage(jid, { text });

    if (!response?.key?.id) {
      throw new Error("WhatsApp nao confirmou o envio da mensagem de texto");
    }

    logger.info(`Texto enviado para ${normalized} (${jid})`);

    await messageService.saveOutbound({
      leadId: lead.id,
      type: "text",
      text,
      messageId: response.key.id
    });

    return response;
  }

  async sendAudio(phone, url) {
    assertConnected(this);

    const { jid, phone: normalized } = await this.resolveJid(phone);
    const lead = await leadService.upsertByPhone({ phone: normalized });
    const { buffer, mimetype } = await loadMediaFromUrl(url);

    await this.simulateHumanDelay(jid, 30);
    const response = await this.sock.sendMessage(jid, {
      audio: buffer,
      ptt: true,
      mimetype: mimetype.includes("ogg") ? mimetype : "audio/ogg; codecs=opus"
    });

    if (!response?.key?.id) {
      throw new Error("WhatsApp nao confirmou o envio do audio");
    }

    logger.info(`Audio enviado para ${normalized} (${jid})`);

    await messageService.saveOutbound({
      leadId: lead.id,
      type: "audio",
      mediaUrl: url.startsWith("data:") ? "[audio embutido]" : url.includes("/storage/media/") ? "[biblioteca]" : url,
      messageId: response.key.id
    });

    return response;
  }

  async sendImage(phone, url, caption = "") {
    assertConnected(this);

    const { jid, phone: normalized } = await this.resolveJid(phone);
    const lead = await leadService.upsertByPhone({ phone: normalized });
    const { buffer, mimetype } = await loadMediaFromUrl(url);

    await this.simulateHumanDelay(jid, caption?.length || 20);
    const response = await this.sock.sendMessage(jid, {
      image: buffer,
      mimetype: mimetype.startsWith("image/") ? mimetype : "image/jpeg",
      caption
    });

    if (!response?.key?.id) {
      throw new Error("WhatsApp nao confirmou o envio da imagem");
    }

    logger.info(`Imagem enviada para ${normalized} (${jid})`);

    await messageService.saveOutbound({
      leadId: lead.id,
      type: "image",
      text: caption,
      mediaUrl: url.startsWith("data:") ? "[imagem embutida]" : url,
      messageId: response.key.id
    });

    return response;
  }
}

export const whatsappService = new WhatsAppService();
