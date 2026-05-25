import { prisma } from "../db/prisma.js";
import { leadService } from "../services/lead.service.js";
import { whatsappService } from "../services/whatsapp.service.js";
import { settingsService } from "../services/settings.service.js";

function previewText(message) {
  if (!message) return null;
  if (message.text) {
    const t = message.text.trim();
    return t.length > 80 ? `${t.slice(0, 80)}…` : t;
  }
  if (message.type === "audio") return "[Áudio]";
  if (message.type === "image") return "[Imagem]";
  return `[${message.type || "mensagem"}]`;
}

export const dashboardController = {
  stats: async (_req, res, next) => {
    try {
      const [
        leads,
        messagesTotal,
        messagesIn,
        messagesOut,
        funnelsTotal,
        funnelsActive,
        mediaTotal,
        mediaAudio,
        recentRows
      ] = await Promise.all([
        leadService.count(),
        prisma.message.count(),
        prisma.message.count({ where: { direction: "IN" } }),
        prisma.message.count({ where: { direction: "OUT" } }),
        prisma.funnel.count(),
        prisma.funnel.count({ where: { isActive: true } }),
        prisma.mediaAsset.count(),
        prisma.mediaAsset.count({ where: { type: "audio" } }),
        prisma.lead.findMany({
          take: 6,
          orderBy: { updatedAt: "desc" },
          include: {
            messages: { orderBy: { createdAt: "desc" }, take: 1 }
          }
        })
      ]);

      const recentLeads = recentRows.map((lead) => {
        const last = lead.messages[0];
        return {
          id: lead.id,
          phone: lead.phone,
          name: lead.name,
          updatedAt: lead.updatedAt,
          lastMessage: last
            ? {
                direction: last.direction,
                type: last.type,
                preview: previewText(last),
                createdAt: last.createdAt
              }
            : null
        };
      });

      const settings = await settingsService.get();
      const automationFunnels = await prisma.funnel.findMany();
      const funnelsWithAutomation = automationFunnels.filter((f) => {
        try {
          const def = JSON.parse(f.definition);
          return Boolean(def?.automation?.enabled);
        } catch {
          return false;
        }
      }).length;

      const allowlistedLeads = await prisma.lead.count({
        where: { allowAutomation: true, isPersonal: false }
      });

      res.json({
        leads,
        messages: { total: messagesTotal, in: messagesIn, out: messagesOut },
        funnels: { total: funnelsTotal, active: funnelsActive, automationEnabled: funnelsWithAutomation },
        media: { total: mediaTotal, audio: mediaAudio },
        automation: {
          globalEnabled: settings.automationGlobalEnabled,
          allowlistedLeads
        },
        whatsapp: whatsappService.getStatus(),
        recentLeads
      });
    } catch (error) {
      next(error);
    }
  }
};
