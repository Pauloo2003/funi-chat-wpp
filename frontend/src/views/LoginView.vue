<script setup>
import { ref } from "vue";
import { useRouter } from "vue-router";
import { APP_NAME, STORAGE_LOGGED, STORAGE_USER } from "../constants/brand.js";

const router = useRouter();
const name = ref("");

const enter = () => {
  localStorage.setItem(STORAGE_LOGGED, "1");
  localStorage.setItem(STORAGE_USER, name.value || "Operador");
  router.push("/dashboard");
};
</script>

<template>
  <div class="min-h-screen flex items-center justify-center p-5">
    <div class="card w-full max-w-md p-8">
      <p class="font-display text-3xl">{{ APP_NAME }}</p>
      <p class="mt-2 text-sm text-zinc-400">Painel local de automacao de vendas no WhatsApp.</p>

      <div class="mt-6 space-y-3">
        <input v-model="name" class="input" placeholder="Seu nome (opcional)" />
        <button @click="enter" class="btn-primary w-full">Entrar no painel</button>
      </div>
    </div>
  </div>
</template>
