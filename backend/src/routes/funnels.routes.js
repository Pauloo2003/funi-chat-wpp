import { Router } from "express";
import { funnelController } from "../controllers/funnel.controller.js";

export const funnelRoutes = Router();

funnelRoutes.get("/", funnelController.list);
funnelRoutes.post("/", funnelController.create);
funnelRoutes.put("/:id", funnelController.update);
funnelRoutes.post("/:id/dispatch", funnelController.dispatch);
funnelRoutes.patch("/:id/toggle", funnelController.toggle);
funnelRoutes.delete("/:id", funnelController.remove);
