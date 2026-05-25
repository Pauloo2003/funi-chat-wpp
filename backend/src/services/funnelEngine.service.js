import { env } from "../config/env.js";
import { logger } from "../config/logger.js";
import { funnelProgressRepository } from "../repositories/funnelProgress.repository.js";
import { funnelRepository } from "../repositories/funnel.repository.js";
import { leadService } from "./lead.service.js";
import { randomBetween, sleep } from "../utils/sleep.js";
import { normalizePhone } from "../utils/phone.js";
import { resolveStepMediaSource } from "./media.service.js";

class FunnelEngineService {
  async dispatchToPhone(funnelId, phone) {
    const funnel = await funnelRepository.findById(funnelId);
    if (!funnel) throw new Error("Funil nao encontrado");

    const normalizedPhone = normalizePhone(phone);
    const lead = await leadService.upsertByPhone({ phone: normalizedPhone, name: null });

    const progress = await funnelProgressRepository.upsert(lead.id, funnel.id, {
      currentStep: 0,
      status: "active",
      lastInboundText: "",
      waitingSince: null
    });

    logger.info(`Enviando funil "${funnel.name}" para ${normalizedPhone}`);
    await this.run(lead.id, funnel, progress, "", { manual: true });
    return { leadId: lead.id, funnelId: funnel.id, phone: normalizedPhone };
  }

  async onInboundMessage(lead, inboundText) {
    const { automationService } = await import("./automation.service.js");
    const decision = await automationService.evaluateInbound({ lead, text: inboundText || "" });

    if (!decision.run) {
      await automationService.logSkip(lead.phone, decision.reason);
      return;
    }

    const funnel = decision.funnel;
    let progress = decision.progress;

    if (!progress) {
      progress = await funnelProgressRepository.upsert(lead.id, funnel.id, {
        currentStep: 0,
        status: "active",
        lastInboundText: inboundText || "",
        waitingSince: null
      });
      logger.info(
        `Automacao iniciada: funil "${funnel.name}" para ${lead.phone} (${decision.reason})`
      );
      await this.run(lead.id, funnel, progress, inboundText || "", { manual: false });
      return;
    }

    const patch = {
      lastInboundText: inboundText || progress.lastInboundText || ""
    };

    if (progress.status === "waiting") {
      patch.currentStep = progress.currentStep + 1;
      patch.status = "active";
      patch.waitingSince = null;
    }

    const updatedProgress = await funnelProgressRepository.updateById(progress.id, patch);
    await this.run(lead.id, funnel, updatedProgress, patch.lastInboundText, { manual: false });
  }

  async run(leadId, funnel, progress, inboundText = "", options = {}) {
    const manual = Boolean(options.manual);
    const lead = await leadService.findById(leadId);
    if (!lead) return;

    const definition = funnel.definition || {};
    const steps = Array.isArray(definition.steps) ? definition.steps : [];
    if (!steps.length) return;

    let pointer = progress.currentStep;

    while (pointer < steps.length) {
      const step = steps[pointer];

      if (step.type === "wait") {
        if (manual) {
          pointer += 1;
          await funnelProgressRepository.updateById(progress.id, {
            currentStep: pointer,
            status: "active"
          });
          continue;
        }

        await funnelProgressRepository.updateById(progress.id, {
          currentStep: pointer,
          status: "waiting",
          waitingSince: new Date()
        });
        return;
      }

      if (step.type === "delay") {
        const minMs = Number(step.minMs || env.defaultDelayMinMs);
        const maxMs = Number(step.maxMs || env.defaultDelayMaxMs);
        await sleep(randomBetween(minMs, maxMs));

        pointer += 1;
        await funnelProgressRepository.updateById(progress.id, {
          currentStep: pointer,
          status: "active"
        });
        continue;
      }

      if (step.type === "condition") {
        if (manual) {
          pointer += 1;
          await funnelProgressRepository.updateById(progress.id, {
            currentStep: pointer,
            status: "active"
          });
          continue;
        }

        const sourceText = (inboundText || progress.lastInboundText || "").toLowerCase();
        const contains = (step.contains || "").toLowerCase();
        const stepsById = new Map(steps.map((item, index) => [item.id, index]));

        if (contains && sourceText.includes(contains) && step.ifTrueGoTo) {
          pointer = stepsById.get(step.ifTrueGoTo) ?? pointer + 1;
        } else if (step.ifFalseGoTo) {
          pointer = stepsById.get(step.ifFalseGoTo) ?? pointer + 1;
        } else {
          pointer += 1;
        }

        await funnelProgressRepository.updateById(progress.id, {
          currentStep: pointer,
          status: "active"
        });
        continue;
      }

      const { whatsappService } = await import("./whatsapp.service.js");

      if (step.type === "message" && step.text) {
        await whatsappService.sendText(lead.phone, step.text);
      }

      if (step.type === "audio" && (step.url || step.mediaId)) {
        const source = await resolveStepMediaSource(step);
        const ref = source.kind === "file" ? source.path : source.url;
        await whatsappService.sendAudio(lead.phone, ref);
      }

      if (step.type === "image" && (step.url || step.mediaId)) {
        const source = await resolveStepMediaSource(step);
        const ref = source.kind === "file" ? source.path : source.url;
        await whatsappService.sendImage(lead.phone, ref, step.caption || "");
      }

      pointer += 1;
      await funnelProgressRepository.updateById(progress.id, {
        currentStep: pointer,
        status: "active"
      });
    }

    await funnelProgressRepository.updateById(progress.id, {
      status: "completed",
      currentStep: pointer
    });

    logger.info(`Funil finalizado para lead ${leadId}`);
  }
}

export const funnelEngineService = new FunnelEngineService();
