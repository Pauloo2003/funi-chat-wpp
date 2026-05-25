import { settingsService } from "../services/settings.service.js";

export const settingsController = {
  getAutomation: async (_req, res, next) => {
    try {
      const row = await settingsService.get();
      res.json({ automationGlobalEnabled: row.automationGlobalEnabled });
    } catch (error) {
      next(error);
    }
  },

  setAutomation: async (req, res, next) => {
    try {
      const { automationGlobalEnabled } = req.body;
      const row = await settingsService.setAutomationGlobalEnabled(automationGlobalEnabled);
      res.json({ automationGlobalEnabled: row.automationGlobalEnabled });
    } catch (error) {
      next(error);
    }
  }
};
