export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export const randomBetween = (min, max) => {
  const safeMin = Number.isFinite(min) ? min : 300;
  const safeMax = Number.isFinite(max) ? max : safeMin;
  return Math.floor(Math.random() * (safeMax - safeMin + 1)) + safeMin;
};
