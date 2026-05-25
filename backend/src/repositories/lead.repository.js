import { prisma } from "../db/prisma.js";

export const leadRepository = {
  findByPhone: (phone) => prisma.lead.findUnique({ where: { phone } }),

  upsertByPhone: ({ phone, name, allowAutomation, isPersonal }) =>
    prisma.lead.upsert({
      where: { phone },
      update: {
        ...(name !== undefined ? { name: name || null } : {}),
        ...(allowAutomation !== undefined ? { allowAutomation: Boolean(allowAutomation) } : {}),
        ...(isPersonal !== undefined ? { isPersonal: Boolean(isPersonal) } : {})
      },
      create: {
        phone,
        name: name || null,
        allowAutomation: allowAutomation !== undefined ? Boolean(allowAutomation) : false,
        isPersonal: isPersonal !== undefined ? Boolean(isPersonal) : false
      }
    }),

  updateFlags: (id, data) =>
    prisma.lead.update({
      where: { id },
      data: {
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.allowAutomation !== undefined
          ? { allowAutomation: Boolean(data.allowAutomation) }
          : {}),
        ...(data.isPersonal !== undefined ? { isPersonal: Boolean(data.isPersonal) } : {})
      }
    }),

  findById: (id) => prisma.lead.findUnique({ where: { id } }),

  listWithLastMessage: () =>
    prisma.lead.findMany({
      include: {
        messages: {
          orderBy: { createdAt: "desc" },
          take: 1
        }
      },
      orderBy: { updatedAt: "desc" }
    }),

  count: () => prisma.lead.count()
};
