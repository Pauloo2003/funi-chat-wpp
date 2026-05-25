import { prisma } from "../db/prisma.js";

export const settingsRepository = {
  get: async () => {
    let row = await prisma.appSetting.findUnique({ where: { id: 1 } });
    if (!row) {
      row = await prisma.appSetting.create({ data: { id: 1, automationGlobalEnabled: false } });
    }
    return row;
  },

  updateAutomationGlobal: (enabled) =>
    prisma.appSetting.upsert({
      where: { id: 1 },
      update: { automationGlobalEnabled: enabled },
      create: { id: 1, automationGlobalEnabled: enabled }
    })
};
