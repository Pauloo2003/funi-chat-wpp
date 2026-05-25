import { funnelRepository } from "../repositories/funnel.repository.js";
import { funnelEngineService } from "./funnelEngine.service.js";
import { funnelMediaService } from "./funnelMedia.service.js";

async function prepareDefinition(definition) {
  const { definition: next } = await funnelMediaService.prepareDefinition(definition);
  return next;
}

export const funnelService = {
  list: () => funnelRepository.list(),

  create: async ({ name, definition, isActive }) => {
    const prepared = await prepareDefinition(definition);
    const row = await funnelRepository.create({ name, definition: prepared, isActive });
    return funnelRepository.findById(row.id);
  },

  update: async (id, { name, definition, isActive }) => {
    const prepared = await prepareDefinition(definition);
    await funnelRepository.update(id, { name, definition: prepared, isActive });
    return funnelRepository.findById(id);
  },

  toggle: async (id, isActive) => {
    await funnelRepository.toggle(id, isActive);
    return funnelRepository.findById(id);
  },

  findById: (id) => funnelRepository.findById(id),

  remove: (id) => funnelRepository.remove(id),

  dispatch: (id, phone) => funnelEngineService.dispatchToPhone(id, phone)
};
