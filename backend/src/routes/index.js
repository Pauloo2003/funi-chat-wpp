import { Router } from "express";
import { dashboardRoutes } from "./dashboard.routes.js";
import { whatsappRoutes } from "./whatsapp.routes.js";
import { conversationRoutes } from "./conversations.routes.js";
import { funnelRoutes } from "./funnels.routes.js";
import { mediaRoutes } from "./media.routes.js";
import { settingsRoutes } from "./settings.routes.js";

export const router = Router();

router.get("/health", (_req, res) => {
  res.json({ ok: true, service: "funilchat-backend" });
});

router.use("/dashboard", dashboardRoutes);
router.use("/whatsapp", whatsappRoutes);
router.use("/conversations", conversationRoutes);
router.use("/funnels", funnelRoutes);
router.use("/media", mediaRoutes);
router.use("/settings", settingsRoutes);
