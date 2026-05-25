import { leadRepository } from "../repositories/lead.repository.js";

export const leadService = {
  upsertByPhone: (payload) => leadRepository.upsertByPhone(payload),
  findByPhone: (phone) => leadRepository.findByPhone(phone),
  listWithLastMessage: () => leadRepository.listWithLastMessage(),
  findById: (id) => leadRepository.findById(id),
  updateFlags: (id, data) => leadRepository.updateFlags(id, data),
  count: () => leadRepository.count()
};
