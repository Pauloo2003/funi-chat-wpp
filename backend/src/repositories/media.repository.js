import { prisma } from "../db/prisma.js";

export const mediaRepository = {
  list: (filters = {}) =>
    prisma.mediaAsset.findMany({
      where: {
        ...(filters.type ? { type: filters.type } : {})
      },
      orderBy: { createdAt: "desc" }
    }),

  findById: (id) => prisma.mediaAsset.findUnique({ where: { id } }),

  findBySourceId: (sourceId) =>
    prisma.mediaAsset.findFirst({
      where: { sourceId }
    }),

  create: (data) => prisma.mediaAsset.create({ data }),

  remove: (id) => prisma.mediaAsset.delete({ where: { id } })
};
