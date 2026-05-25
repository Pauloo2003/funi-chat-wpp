import { settingsRepository } from "../repositories/settings.repository.js";

export const settingsService = {
  get: () => settingsRepository.get(),

  isAutomationGlobalEnabled: async () => {
    const row = await settingsRepository.get();
    return Boolean(row.automationGlobalEnabled);
  },

  setAutomationGlobalEnabled: (enabled) => settingsRepository.updateAutomationGlobal(Boolean(enabled))
};
