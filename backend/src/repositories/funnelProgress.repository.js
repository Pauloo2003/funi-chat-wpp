import { prisma } from "../db/prisma.js";

export const funnelProgressRepository = {
  findByLeadAndFunnel: (leadId, funnelId) =>
    prisma.funnelProgress.findUnique({
      where: { leadId_funnelId: { leadId, funnelId } }
    }),

  upsert: (leadId, funnelId, data) =>
    prisma.funnelProgress.upsert({
      where: { leadId_funnelId: { leadId, funnelId } },
      update: data,
      create: {
        leadId,
        funnelId,
        ...data
      }
    }),

  updateById: (id, data) => prisma.funnelProgress.update({ where: { id }, data })
};
