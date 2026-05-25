import { messageRepository } from "../repositories/message.repository.js";

export const messageService = {
  saveInbound: async ({ leadId, type, text, messageId }) =>
    messageRepository.create({
      leadId,
      direction: "IN",
      type,
      text,
      messageId
    }),

  saveOutbound: async ({ leadId, type, text, mediaUrl, messageId }) =>
    messageRepository.create({
      leadId,
      direction: "OUT",
      type,
      text,
      mediaUrl,
      messageId
    }),

  listByLeadId: (leadId) => messageRepository.listByLeadId(leadId),

  count: () => messageRepository.count()
};
