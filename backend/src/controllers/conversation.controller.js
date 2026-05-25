import { leadService } from "../services/lead.service.js";
import { messageService } from "../services/message.service.js";
import { whatsappService } from "../services/whatsapp.service.js";
import { normalizePhone } from "../utils/phone.js";

export const conversationController = {
  createLead: async (req, res, next) => {
    try {
      const { phone, name, allowAutomation, isPersonal } = req.body;
      const normalized = normalizePhone(phone);
      const lead = await leadService.upsertByPhone({
        phone: normalized,
        name: name?.trim() || null,
        allowAutomation: isPersonal ? false : Boolean(allowAutomation),
        isPersonal: Boolean(isPersonal)
      });

      res.status(201).json({
        id: lead.id,
        phone: lead.phone,
        name: lead.name,
        allowAutomation: lead.allowAutomation,
        isPersonal: lead.isPersonal,
        updatedAt: lead.updatedAt,
        lastMessage: null
      });
    } catch (error) {
      next(error);
    }
  },

  listLeads: async (_req, res, next) => {
    try {
      const leads = await leadService.listWithLastMessage();
      const response = leads.map((lead) => ({
        id: lead.id,
        phone: lead.phone,
        name: lead.name,
        allowAutomation: lead.allowAutomation,
        isPersonal: lead.isPersonal,
        updatedAt: lead.updatedAt,
        lastMessage: lead.messages[0] || null
      }));
      res.json(response);
    } catch (error) {
      next(error);
    }
  },

  listMessages: async (req, res, next) => {
    try {
      const leadId = Number(req.params.leadId);
      const messages = await messageService.listByLeadId(leadId);
      res.json(messages);
    } catch (error) {
      next(error);
    }
  },

  updateLead: async (req, res, next) => {
    try {
      const leadId = Number(req.params.leadId);
      const { allowAutomation, isPersonal, name } = req.body;

      const lead = await leadService.findById(leadId);
      if (!lead) return res.status(404).json({ message: "Lead nao encontrado" });

      const patch = {};
      if (name !== undefined) patch.name = name?.trim() || null;
      if (isPersonal !== undefined) {
        patch.isPersonal = Boolean(isPersonal);
        if (patch.isPersonal) patch.allowAutomation = false;
      }
      if (allowAutomation !== undefined && !patch.isPersonal) {
        patch.allowAutomation = Boolean(allowAutomation);
      }

      const updated = await leadService.updateFlags(leadId, patch);
      res.json({
        id: updated.id,
        phone: updated.phone,
        name: updated.name,
        allowAutomation: updated.allowAutomation,
        isPersonal: updated.isPersonal,
        updatedAt: updated.updatedAt
      });
    } catch (error) {
      next(error);
    }
  },

  sendManualMessage: async (req, res, next) => {
    try {
      const leadId = Number(req.params.leadId);
      const { text } = req.body;
      if (!text) return res.status(400).json({ message: "text e obrigatorio" });

      const lead = await leadService.findById(leadId);
      if (!lead) return res.status(404).json({ message: "Lead nao encontrado" });

      const result = await whatsappService.sendText(lead.phone, text);
      res.json({ ok: true, messageId: result?.key?.id });
    } catch (error) {
      next(error);
    }
  }
};
