import { app } from "./app.js";
import { env } from "./config/env.js";
import { logger } from "./config/logger.js";
import { whatsappService } from "./services/whatsapp.service.js";

const start = async () => {
  await whatsappService.init();

  app.listen(env.port, () => {
    logger.info(`Backend iniciado na porta ${env.port}`);
  });
};

start().catch((error) => {
  logger.error("Falha ao iniciar servidor", error);
  process.exit(1);
});
