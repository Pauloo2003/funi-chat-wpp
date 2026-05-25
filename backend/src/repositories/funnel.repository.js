import { prisma } from "../db/prisma.js";

export const funnelRepository = {
  list: async () => {
    const rows = await prisma.funnel.findMany({ orderBy: { updatedAt: "desc" } });
    return rows.map((r) => ({ ...r, definition: tryParseJson(r.definition) }));
  },

  findById: async (id) => {
    const r = await prisma.funnel.findUnique({ where: { id } });
    if (!r) return null;
    return { ...r, definition: tryParseJson(r.definition) };
  },

  listWithAutomationEnabled: async () => {
    const rows = await prisma.funnel.findMany({ orderBy: { updatedAt: "desc" } });
    return rows
      .map((r) => ({ ...r, definition: tryParseJson(r.definition) }))
      .filter((f) => Boolean(f.definition?.automation?.enabled));
  },

  findActive: async () => {
    const r = await prisma.funnel.findFirst({
      where: { isActive: true },
      orderBy: { updatedAt: "desc" }
    });
    if (!r) return null;
    return { ...r, definition: tryParseJson(r.definition) };
  },

  create: ({ name, definition, isActive = false }) =>
    prisma.funnel.create({
      data: { name, definition: JSON.stringify(definition), isActive }
    }),

  update: (id, { name, definition, isActive }) =>
    prisma.funnel.update({
      where: { id },
      data: {
        name,
        definition: JSON.stringify(definition),
        isActive
      }
    }),

  toggle: async (id, isActive) =>
    prisma.$transaction([
      prisma.funnel.updateMany({ data: { isActive: false } }),
      prisma.funnel.update({ where: { id }, data: { isActive } })
    ]),

  remove: (id) => prisma.funnel.delete({ where: { id } })
};

function tryParseJson(value) {
  try {
    return typeof value === "string" ? JSON.parse(value) : value;
  } catch (e) {
    return value;
  }
}
