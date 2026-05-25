import { prisma } from "../db/prisma.js";

export const messageRepository = {
  create: (data) => prisma.message.create({ data }),

  listByLeadId: (leadId) =>
    prisma.message.findMany({
      where: { leadId },
      orderBy: { createdAt: "asc" }
    }),

  count: () => prisma.message.count()
};
