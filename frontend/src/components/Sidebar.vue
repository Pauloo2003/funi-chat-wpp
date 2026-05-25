<script setup>
import { useRoute, useRouter } from "vue-router";
import { APP_NAME, APP_TAGLINE, STORAGE_LOGGED } from "../constants/brand.js";

const route = useRoute();
const router = useRouter();

const items = [
  { label: "Dashboard", path: "/dashboard" },
  { label: "QR Code", path: "/qr" },
  { label: "Conversas", path: "/conversas" },
  { label: "Funis", path: "/funis" },
  { label: "Midias", path: "/midias" }
];

const logout = () => {
  localStorage.removeItem(STORAGE_LOGGED);
  router.push("/login");
};
</script>

<template>
  <aside class="flex h-full w-64 shrink-0 flex-col border-r border-white/10 bg-panel/80 p-4 md:w-72 md:p-6">
    <div>
      <p class="font-display text-xl">{{ APP_NAME }}</p>
      <p class="mt-1 text-xs text-zinc-400">{{ APP_TAGLINE }}</p>
    </div>

    <nav class="mt-6 flex-1 space-y-2">
      <button
        v-for="item in items"
        :key="item.path"
        @click="$router.push(item.path)"
        class="w-full rounded-xl px-3 py-2 text-left text-sm transition"
        :class="route.path === item.path ? 'bg-amber-500 font-semibold text-zinc-900' : 'bg-white/5 hover:bg-white/10'"
      >
        {{ item.label }}
      </button>
    </nav>

    <button @click="logout" class="btn-muted mt-4 w-full shrink-0">Sair</button>
  </aside>
</template>
