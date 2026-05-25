import { funnelService } from "../services/funnel.service.js";
import { validateFunnelDefinition } from "../utils/funnelValidator.js";

export const funnelController = {
  list: async (_req, res, next) => {
    try {
      const data = await funnelService.list();
      res.json(data);
    } catch (error) {
      next(error);
    }
  },

  create: async (req, res, next) => {
    try {
      const { name, definition, isActive } = req.body;
      const normalized = validateFunnelDefinition(definition);
      const data = await funnelService.create({ name, definition: normalized, isActive: Boolean(isActive) });
      res.status(201).json(data);
    } catch (error) {
      next(error);
    }
  },

  update: async (req, res, next) => {
    try {
      const id = Number(req.params.id);
      const { name, definition, isActive } = req.body;
      const normalized = validateFunnelDefinition(definition);
      const data = await funnelService.update(id, { name, definition: normalized, isActive: Boolean(isActive) });
      res.json(data);
    } catch (error) {
      next(error);
    }
  },

  toggle: async (req, res, next) => {
    try {
      const id = Number(req.params.id);
      const { isActive } = req.body;
      const data = await funnelService.toggle(id, Boolean(isActive));
      res.json(data);
    } catch (error) {
      next(error);
    }
  },

  dispatch: async (req, res, next) => {
    try {
      const id = Number(req.params.id);
      const { phone } = req.body;
      if (!phone) {
        return res.status(400).json({ message: "Informe o telefone (phone) no corpo da requisicao" });
      }

      const result = await funnelService.dispatch(id, phone);
      res.json({ ok: true, message: "Funil enviado com sucesso", ...result });
    } catch (error) {
      next(error);
    }
  },

  remove: async (req, res, next) => {
    try {
      const id = Number(req.params.id);
      const existing = await funnelService.findById(id);
      if (!existing) {
        return res.status(404).json({ message: "Funil nao encontrado" });
      }
      await funnelService.remove(id);
      res.json({ ok: true, id });
    } catch (error) {
      next(error);
    }
  }
};
