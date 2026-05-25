<script setup>
import { computed, onMounted, ref } from "vue";
import { api } from "../services/api";
import { mediaFileUrl } from "../utils/media.js";

const items = ref([]);
const filter = ref("audio");
const error = ref("");
const info = ref("");
const loading = ref(false);
const migrating = ref(false);

const load = async () => {
  loading.value = true;
  error.value = "";
  try {
    const query = filter.value ? `?type=${encodeURIComponent(filter.value)}` : "";
    items.value = await api.get(`/media${query}`);
  } catch (err) {
    error.value = err.message;
  } finally {
    loading.value = false;
  }
};

const migrate = async () => {
  migrating.value = true;
  error.value = "";
  info.value = "";
  try {
    const result = await api.post("/media/migrate-from-funnels", {});
    info.value = `${result.totalInLibrary} midia(s) na biblioteca. ${result.funnelsUpdated} funil(is) atualizado(s).`;
    await load();
  } catch (err) {
    error.value = err.message;
  } finally {
    migrating.value = false;
  }
};

const formatSize = (bytes) => {
  if (!bytes) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const emptyHint = computed(() => {
  if (filter.value === "audio") {
    return "Nenhum audio na biblioteca. Clique em extrair midias dos funis importados.";
  }
  return "Nenhuma midia neste filtro.";
});

onMounted(load);
</script>

<template>
  <section class="flex h-full min-h-0 flex-col">
    <div class="mb-4 flex shrink-0 flex-wrap items-center justify-between gap-3">
      <h1 class="font-display text-2xl">Biblioteca de midias</h1>
      <div class="flex flex-wrap gap-2">
        <button class="btn-muted" type="button" :disabled="loading" @click="load">Atualizar</button>
        <button class="btn-primary" type="button" :disabled="migrating" @click="migrate">
          {{ migrating ? "Extraindo..." : "Extrair midias dos funis" }}
        </button>
      </div>
    </div>

    <p v-if="error" class="mb-3 shrink-0 text-sm text-red-300">{{ error }}</p>
    <p v-if="info" class="mb-3 shrink-0 text-sm text-amber-300">{{ info }}</p>

    <p class="mb-4 shrink-0 text-sm text-zinc-400">
      Audios e imagens dos funis ficam aqui em arquivos separados. Voce pode ouvir antes de enviar.
      Se importou funis antigos com base64, use o botao acima uma vez para popular a biblioteca.
    </p>

    <div class="mb-4 flex shrink-0 flex-wrap gap-2">
      <button
        class="rounded-xl px-3 py-1.5 text-sm transition"
        :class="filter === 'audio' ? 'bg-amber-500 font-semibold text-zinc-900' : 'bg-white/5 hover:bg-white/10'"
        type="button"
        @click="filter = 'audio'; load()"
      >
        Audios
      </button>
      <button
        class="rounded-xl px-3 py-1.5 text-sm transition"
        :class="filter === 'image' ? 'bg-amber-500 font-semibold text-zinc-900' : 'bg-white/5 hover:bg-white/10'"
        type="button"
        @click="filter = 'image'; load()"
      >
        Imagens
      </button>
      <button
        class="rounded-xl px-3 py-1.5 text-sm transition"
        :class="filter === '' ? 'bg-amber-500 font-semibold text-zinc-900' : 'bg-white/5 hover:bg-white/10'"
        type="button"
        @click="filter = ''; load()"
      >
        Todas
      </button>
    </div>

    <div class="min-h-0 flex-1 overflow-auto">
      <div v-if="loading" class="text-sm text-zinc-400">Carregando...</div>

      <div v-else-if="!items.length" class="card p-6 text-sm text-zinc-400">
        {{ emptyHint }}
      </div>

      <div v-else class="grid gap-3 lg:grid-cols-2">
        <div v-for="item in items" :key="item.id" class="card p-4">
          <div class="flex items-start justify-between gap-2">
            <div>
              <p class="font-semibold">{{ item.name || `Midia #${item.id}` }}</p>
              <p class="text-xs text-zinc-400">
                {{ item.type }} · {{ formatSize(item.size) }} · ID {{ item.id }}
              </p>
            </div>
          </div>

          <audio
            v-if="item.type === 'audio'"
            class="mt-3 w-full"
            controls
            preload="metadata"
            :src="mediaFileUrl(item.id)"
          />

          <img
            v-else-if="item.type === 'image'"
            class="mt-3 max-h-48 rounded-lg object-contain"
            :alt="item.name || 'imagem'"
            :src="mediaFileUrl(item.id)"
          />

          <p v-else class="mt-3 text-xs text-zinc-500">Preview nao disponivel para {{ item.type }}.</p>
        </div>
      </div>
    </div>
  </section>
</template>
