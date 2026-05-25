const withTimestamp = (level, message, meta) => {
  const timestamp = new Date().toISOString();
  if (meta) {
    console[level](`[${timestamp}] ${message}`, meta);
    return;
  }
  console[level](`[${timestamp}] ${message}`);
};

export const logger = {
  info: (message, meta) => withTimestamp("log", message, meta),
  warn: (message, meta) => withTimestamp("warn", message, meta),
  error: (message, meta) => withTimestamp("error", message, meta)
};
