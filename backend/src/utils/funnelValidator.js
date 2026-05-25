import { normalizeImportedFunnel } from "../../../shared/legacyFunnelImport.js";

export function validateFunnelDefinition(definition) {
  const { definition: normalized } = normalizeImportedFunnel(definition);

  if (!normalized || !Array.isArray(normalized.steps)) {
    throw new Error("Definicao deve conter 'steps' como array");
  }

  const allowed = new Set(["message", "wait", "condition", "audio", "image", "delay"]);
  const ids = new Set();

  for (let i = 0; i < normalized.steps.length; i++) {
    const step = normalized.steps[i];
    if (typeof step.id === "undefined") {
      throw new Error(`Step index ${i} faltando 'id'`);
    }
    if (ids.has(step.id)) {
      throw new Error(`Step id duplicado: ${step.id}`);
    }
    ids.add(step.id);

    if (!step.type || !allowed.has(step.type)) {
      throw new Error(`Step id ${step.id} tem tipo invalido: ${step.type}`);
    }

    if (step.type === "message" && !step.text) {
      throw new Error(`Step id ${step.id} (message) requer 'text'`);
    }
    if ((step.type === "image" || step.type === "audio") && !step.url && !step.mediaId) {
      throw new Error(`Step id ${step.id} (${step.type}) requer 'url' ou 'mediaId'`);
    }
    if (step.type === "condition") {
      if (!step.contains) {
        throw new Error(`Step id ${step.id} (condition) requer 'contains'`);
      }
      if (!step.ifTrueGoTo && !step.ifFalseGoTo) {
        throw new Error(`Step id ${step.id} (condition) deve ter ifTrueGoTo ou ifFalseGoTo`);
      }
    }
  }

  if (!normalized.automation || typeof normalized.automation !== "object") {
    normalized.automation = {
      enabled: false,
      trigger: "first_inbound",
      keywords: [],
      oncePerLead: true,
      cooldownHours: 24
    };
  } else {
    normalized.automation = {
      enabled: Boolean(normalized.automation.enabled),
      trigger: normalized.automation.trigger || "first_inbound",
      keywords: Array.isArray(normalized.automation.keywords) ? normalized.automation.keywords : [],
      oncePerLead: normalized.automation.oncePerLead !== false,
      cooldownHours: Number(normalized.automation.cooldownHours ?? 24)
    };
  }

  return normalized;
}
