import { ingestMediaInDefinition } from "./media.service.js";

export const funnelMediaService = {
  prepareDefinition: (definition) => ingestMediaInDefinition(definition)
};
