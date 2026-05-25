import { logger } from "../config/logger.js";

export const errorMiddleware = (error, _req, res, _next) => {
  logger.error(error.message, error);

  const status = error.status || (error.message?.includes("nao conectado") ? 503 : 500);
  res.status(status).json({
    message: error.message || "Erro interno no servidor"
  });
};
