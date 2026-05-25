<script setup>
defineProps({
  title: String,
  value: [String, Number],
  subtitle: String,
  tone: {
    type: String,
    default: "neutral"
  }
});

const toneClass = {
  neutral: "text-white",
  success: "text-emerald-400",
  warning: "text-amber-400",
  danger: "text-red-400",
  muted: "text-zinc-300"
};
</script>

<template>
  <div class="card p-5 transition hover:border-white/20">
    <p class="text-sm text-zinc-400">{{ title }}</p>
    <p class="mt-2 text-3xl font-bold" :class="toneClass[tone] || toneClass.neutral">{{ value }}</p>
    <p v-if="subtitle" class="mt-1 text-xs text-zinc-500">{{ subtitle }}</p>
    <slot />
  </div>
</template>
