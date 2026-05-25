import { funnelProgressRepository } from "../repositories/funnelProgress.repository.js";
import { funnelRepository } from "../repositories/funnel.repository.js";
import { logger } from "../config/logger.js";
import { settingsService } from "./settings.service.js";

const DEFAULT_AUTOMATION = {
  enabled: false,
  trigger: "first_inbound",
  keywords: [],
  oncePerLead: true,
  cooldownHours: 24
};

export function normalizeAutomationConfig(raw) {
  if (!raw || typeof raw !== "object") return { ...DEFAULT_AUTOMATION };
  return {
    enabled: Boolean(raw.enabled),
    trigger: raw.trigger || "first_inbound",
    keywords: Array.isArray(raw.keywords)
      ? raw.keywords.map((k) => String(k).trim().toLowerCase()).filter(Boolean)
      : [],
    oncePerLead: raw.oncePerLead !== false,
    cooldownHours: Number(raw.cooldownHours ?? 24)
  };
}

function matchesKeyword(text, keywords) {
  if (!keywords.length) return false;
  const source = (text || "").toLowerCase();
  return keywords.some((word) => source.includes(word));
}

function withinCooldown(progress, cooldownHours) {
  if (!progress || !cooldownHours) return false;
  const ref = progress.updatedAt || progress.createdAt;
  const diffMs = Date.now() - new Date(ref).getTime();
  return diffMs < cooldownHours * 60 * 60 * 1000;
}

async function shouldTriggerForFunnel({ lead, text, funnel }) {
  const automation = normalizeAutomationConfig(funnel.definition?.automation);
  if (!automation.enabled) {
    return { ok: false, reason: "funnel_automation_off" };
  }

  const progress = await funnelProgressRepository.findByLeadAndFunnel(lead.id, funnel.id);

  if (automation.oncePerLead && progress?.status === "completed") {
    return { ok: false, reason: "already_completed" };
  }

  if (withinCooldown(progress, automation.cooldownHours)) {
    return { ok: false, reason: "cooldown" };
  }

  if (progress && (progress.status === "active" || progress.status === "waiting")) {
    return { ok: true, reason: "resume_active", automation, progress };
  }

  if (automation.trigger === "keyword") {
    if (!matchesKeyword(text, automation.keywords)) {
      return { ok: false, reason: "keyword_no_match" };
    }
    return { ok: true, reason: "keyword_match", automation, progress: null };
  }

  if (automation.trigger === "any_inbound") {
    return { ok: true, reason: "any_inbound", automation, progress: null };
  }

  // first_inbound — sem progresso anterior ou só completou fora do cooldown
  if (!progress) {
    return { ok: true, reason: "first_inbound", automation, progress: null };
  }

  return { ok: false, reason: "not_first_inbound" };
}

export const automationService = {
  async evaluateInbound({ lead, text }) {
    const globalOn = await settingsService.isAutomationGlobalEnabled();
    if (!globalOn) {
      return { run: false, reason: "global_off" };
    }

    if (lead.isPersonal) {
      return { run: false, reason: "personal_contact" };
    }

    if (!lead.allowAutomation) {
      return { run: false, reason: "not_allowlisted" };
    }

    const funnels = await funnelRepository.listWithAutomationEnabled();
    if (!funnels.length) {
      return { run: false, reason: "no_automation_funnels" };
    }

    for (const funnel of funnels) {
      const check = await shouldTriggerForFunnel({ lead, text, funnel });
      if (check.ok) {
        return {
          run: true,
          funnel,
          automation: check.automation,
          progress: check.progress,
          reason: check.reason
        };
      }
    }

    return { run: false, reason: "no_matching_trigger" };
  },

  async logSkip(phone, reason) {
    logger.info(`Automacao ignorada (${phone}): ${reason}`);
  }
};
