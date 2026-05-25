<script setup>
import { onMounted, onUnmounted, ref } from "vue";
import { api } from "../services/api";

const data = ref({
  qr: null,
  status: "desconhecido",
  connected: false,
  hasQr: false,
  lastError: null
});
const loading = ref(false);
const resetting = ref(false);
const error = ref("");
let pollTimer = null;

const statusLabel = {
  connected: "Conectado",
  connecting: "Aguardando leitura do QR",
  disconnected: "Desconectado"
};

const loadQr = async () => {
  loading.value = true;
  error.value = "";
  try {
    data.value = await api.get("/whatsapp/qr");
  } catch (err) {
    error.value = err.message;
  } finally {
    loading.value = false;
  }
};

const resetSession = async () => {
  if (!window.confirm("Desconectar e gerar um novo QR Code?")) return;

  resetting.value = true;
  error.value = "";
  try {
    data.value = await api.post("/whatsapp/reset", {});
  } catch (err) {
    error.value = err.message;
  } finally {
    resetting.value = false;
  }
};

onMounted(() => {
  loadQr();
  pollTimer = setInterval(loadQr, 3000);
});

onUnmounted(() => {
  if (pollTimer) clearInterval(pollTimer);
});
</script>

<template>
  <section>
    <div class="flex flex-wrap items-center justify-between gap-3">
      <h1 class="font-display text-2xl">Conexao WhatsApp</h1>
      <div class="flex flex-wrap gap-2">
        <button class="btn-muted" type="button" :disabled="loading" @click="loadQr">
          Atualizar QR
        </button>
        <button class="btn-danger" type="button" :disabled="resetting" @click="resetSession">
          {{ resetting ? "Reiniciando..." : "Novo QR (resetar sessao)" }}
        </button>
      </div>
    </div>

    <div class="mt-6 card flex min-h-80 flex-col items-center justify-center p-5">
      <p class="text-sm text-zinc-400">
        Status:
        <span class="text-white">{{ statusLabel[data.status] || data.status }}</span>
      </p>

      <img
        v-if="data.qr"
        :src="data.qr"
        alt="QR Code WhatsApp"
        class="mt-4 h-64 w-64 rounded-xl bg-white p-3"
      />

      <p v-else-if="data.connected" class="mt-6 text-sm text-emerald-300">
        WhatsApp conectado. Nao e necessario escanear QR agora.
      </p>

      <p v-else class="mt-6 max-w-md text-center text-sm text-zinc-400">
        QR indisponivel no momento. Clique em <strong class="text-zinc-200">Novo QR</strong>
        ou aguarde alguns segundos (atualiza sozinho).
      </p>

      <p v-if="data.lastError" class="mt-3 max-w-md text-center text-xs text-amber-300">
        {{ data.lastError }}
      </p>

      <p v-if="loading" class="mt-3 text-xs text-zinc-500">Carregando...</p>
      <p v-if="error" class="mt-3 text-sm text-red-300">{{ error }}</p>

      <ol class="mt-6 max-w-lg list-decimal space-y-1 pl-5 text-left text-xs text-zinc-500">
        <li>No celular: WhatsApp → Menu → Aparelhos conectados → Conectar aparelho</li>
        <li>Escaneie o QR desta tela (nao use o WhatsApp Web do navegador)</li>
        <li>Mantenha o terminal com <code class="text-zinc-400">bun dev</code> rodando</li>
      </ol>
    </div>
  </section>
</template>
