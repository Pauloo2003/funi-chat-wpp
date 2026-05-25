<script setup>
import { computed, onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import { api } from "../services/api";
import StatCard from "../components/StatCard.vue";
import { APP_NAME, APP_TAGLINE, STORAGE_USER } from "../constants/brand.js";

const router = useRouter();
const loading = ref(false);
const stats = ref({
  leads: 0,
  messages: { total: 0, in: 0, out: 0 },
  funnels: { total: 0, active: 0, automationEnabled: 0 },
  media: { total: 0, audio: 0 },
  automation: { globalEnabled: false, allowlistedLeads: 0 },
  whatsapp: { status: "desconhecido", connected: false },
  recentLeads: []
});
const error = ref("");
const savingAutomation = ref(false);

const operatorName = computed(() => localStorage.getItem(STORAGE_USER) || "Operador");

const whatsappLabel = computed(() => {
  const s = stats.value.whatsapp?.status || "desconhecido";
  const map = {
    connected: "Conectado",
    connecting: "Conectando…",
    disconnected: "Desconectado",
    desconhecido: "Desconhecido"
  };
  return map[s] || s;
});

const whatsappTone = computed(() => {
  if (stats.value.whatsapp?.connected) return "success";
  if (stats.value.whatsapp?.status === "connecting") return "warning";
  return "danger";
});

const quickActions = [
  { label: "Conectar WhatsApp", desc: "QR Code e status da sessão", path: "/qr", accent: true },
  { label: "Funis", desc: "Importar e disparar sequências", path: "/funis" },
  { label: "Mídias", desc: "Ouvir áudios da biblioteca", path: "/midias" },
  { label: "Conversas", desc: "Leads e envio manual", path: "/conversas" }
];

const formatRelative = (iso) => {
  if (!iso) return "";
  const diff = Date.now() - new Date(iso).getTime();
  const min = Math.floor(diff / 60000);
  if (min < 1) return "agora";
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h}h`;
  return `${Math.floor(h / 24)}d`;
};

const load = async () => {
  loading.value = true;
  error.value = "";
  try {
    stats.value = await api.get("/dashboard/stats");
  } catch (err) {
    error.value = err.message;
  } finally {
    loading.value = false;
  }
};

const toggleGlobalAutomation = async () => {
  savingAutomation.value = true;
  error.value = "";
  try {
    const next = !stats.value.automation?.globalEnabled;
    const result = await api.patch("/settings/automation", { automationGlobalEnabled: next });
    stats.value.automation = {
      ...stats.value.automation,
      globalEnabled: result.automationGlobalEnabled
    };
  } catch (err) {
    error.value = err.message;
  } finally {
    savingAutomation.value = false;
  }
};

onMounted(load);
</script>

<template>
  <section class="flex h-full min-h-0 flex-col overflow-auto">
    <div class="mb-6 flex shrink-0 flex-wrap items-start justify-between gap-4">
      <div>
        <p class="text-sm text-amber-400/90">Bem-vindo, {{ operatorName }}</p>
        <h1 class="font-display mt-1 text-2xl md:text-3xl">{{ APP_NAME }}</h1>
        <p class="mt-2 max-w-2xl text-sm text-zinc-400">
          {{ APP_TAGLINE }} — painel para conectar seu WhatsApp, organizar funis com áudio e texto,
          e enviar campanhas manualmente para cada lead.
        </p>
      </div>
      <button class="btn-muted shrink-0" type="button" :disabled="loading" @click="load">
        {{ loading ? "Atualizando…" : "Atualizar" }}
      </button>
    </div>

    <p v-if="error" class="mb-4 shrink-0 rounded-lg bg-red-500/10 p-3 text-sm text-red-300">{{ error }}</p>

    <!-- Status WhatsApp em destaque -->
    <div
      class="card mb-6 shrink-0 p-5 md:p-6"
      :class="
        stats.whatsapp?.connected
          ? 'border-emerald-500/30 bg-emerald-500/5'
          : 'border-amber-500/20 bg-amber-500/5'
      "
    >
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div class="flex items-center gap-4">
          <span
            class="flex h-12 w-12 items-center justify-center rounded-2xl text-2xl"
            :class="stats.whatsapp?.connected ? 'bg-emerald-500/20' : 'bg-amber-500/20'"
          >
            {{ stats.whatsapp?.connected ? "✓" : "◎" }}
          </span>
          <div>
            <p class="text-sm text-zinc-400">WhatsApp</p>
            <p class="text-xl font-semibold" :class="whatsappTone === 'success' ? 'text-emerald-400' : 'text-amber-300'">
              {{ whatsappLabel }}
            </p>
            <p class="mt-1 text-xs text-zinc-500">
              {{
                stats.whatsapp?.connected
                  ? "Pronto para enviar funis e mensagens."
                  : "Conecte pelo QR Code para começar a disparar."
              }}
            </p>
          </div>
        </div>
        <button
          v-if="!stats.whatsapp?.connected"
          class="btn-primary"
          type="button"
          @click="router.push('/qr')"
        >
          Ir para QR Code
        </button>
      </div>
    </div>

    <!-- Seguranca automacao -->
    <div class="card mb-6 shrink-0 border-blue-500/20 bg-blue-500/5 p-5">
      <div class="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p class="text-sm font-medium text-zinc-100">Automação segura (WhatsApp pessoal)</p>
          <p class="mt-1 max-w-xl text-xs text-zinc-400">
            Por padrão está <strong class="text-zinc-300">desligada</strong>. Só dispara funil para contatos com
            “Automação permitida” e nunca para “Pessoal”. Mensagens de desconhecidos nem entram no painel.
          </p>
          <p class="mt-2 text-xs text-zinc-500">
            Global: {{ stats.automation?.globalEnabled ? "LIGADA" : "DESLIGADA" }} ·
            {{ stats.automation?.allowlistedLeads ?? 0 }} contato(s) na lista ·
            {{ stats.funnels?.automationEnabled ?? 0 }} funil(is) com automação no JSON
          </p>
        </div>
        <button
          class="btn-primary shrink-0"
          type="button"
          :disabled="savingAutomation"
          @click="toggleGlobalAutomation"
        >
          {{
            savingAutomation
              ? "Salvando…"
              : stats.automation?.globalEnabled
                ? "Desligar automação global"
                : "Ligar automação global"
          }}
        </button>
      </div>
    </div>

    <!-- Métricas -->
    <div class="mb-6 grid shrink-0 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard title="Leads" :value="stats.leads" subtitle="Contatos no CRM" />
      <StatCard
        title="Mensagens"
        :value="stats.messages?.total ?? 0"
        :subtitle="`↑ ${stats.messages?.in ?? 0} recebidas · ↓ ${stats.messages?.out ?? 0} enviadas`"
      />
      <StatCard
        title="Funis"
        :value="stats.funnels?.total ?? 0"
        :subtitle="
          stats.funnels?.active
            ? `${stats.funnels.active} ativo(s) no sistema`
            : 'Nenhum funil marcado como ativo'
        "
      />
      <StatCard
        title="Biblioteca"
        :value="stats.media?.audio ?? 0"
        :subtitle="`${stats.media?.total ?? 0} mídias (áudios + imagens)`"
        tone="warning"
      />
    </div>

    <div class="grid min-h-0 flex-1 gap-6 lg:grid-cols-[1fr_340px]">
      <!-- Atividade recente -->
      <div class="card flex min-h-0 flex-col p-5">
        <h2 class="font-semibold text-zinc-100">Atividade recente</h2>
        <p class="mt-1 text-xs text-zinc-500">Últimos contatos com movimentação no painel</p>

        <div v-if="loading" class="mt-4 text-sm text-zinc-400">Carregando…</div>

        <ul v-else-if="stats.recentLeads?.length" class="mt-4 min-h-0 flex-1 space-y-2 overflow-auto">
          <li
            v-for="lead in stats.recentLeads"
            :key="lead.id"
            class="flex cursor-pointer items-start justify-between gap-3 rounded-xl bg-white/5 px-3 py-3 transition hover:bg-white/10"
            @click="router.push('/conversas')"
          >
            <div class="min-w-0">
              <p class="truncate font-medium">{{ lead.name || lead.phone }}</p>
              <p class="text-xs text-zinc-500">{{ lead.phone }}</p>
              <p v-if="lead.lastMessage?.preview" class="mt-1 truncate text-sm text-zinc-400">
                <span v-if="lead.lastMessage.direction === 'OUT'" class="text-amber-500/80">Você: </span>
                {{ lead.lastMessage.preview }}
              </p>
              <p v-else class="mt-1 text-xs text-zinc-600">Sem mensagens ainda</p>
            </div>
            <span class="shrink-0 text-xs text-zinc-500">
              {{ formatRelative(lead.lastMessage?.createdAt || lead.updatedAt) }}
            </span>
          </li>
        </ul>

        <p v-else class="mt-6 text-sm text-zinc-500">
          Nenhum lead ainda. Abra uma conversa ou dispare um funil para começar.
        </p>

        <button class="btn-muted mt-4 w-full shrink-0 sm:w-auto" type="button" @click="router.push('/conversas')">
          Ver todas as conversas
        </button>
      </div>

      <!-- Ações rápidas + sobre -->
      <div class="flex flex-col gap-4">
        <div class="card p-5">
          <h2 class="font-semibold text-zinc-100">Acesso rápido</h2>
          <div class="mt-3 space-y-2">
            <button
              v-for="action in quickActions"
              :key="action.path"
              type="button"
              class="flex w-full flex-col rounded-xl border px-3 py-3 text-left transition"
              :class="
                action.accent
                  ? 'border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/15'
                  : 'border-white/10 bg-white/5 hover:bg-white/10'
              "
              @click="router.push(action.path)"
            >
              <span class="text-sm font-medium">{{ action.label }}</span>
              <span class="text-xs text-zinc-500">{{ action.desc }}</span>
            </button>
          </div>
        </div>

        <div class="card p-5">
          <h2 class="font-semibold text-zinc-100">O que este sistema faz</h2>
          <ul class="mt-3 space-y-2 text-sm text-zinc-400">
            <li class="flex gap-2">
              <span class="text-amber-400">•</span>
              Conecta WhatsApp via QR (Baileys), sem depender só da extensão do navegador.
            </li>
            <li class="flex gap-2">
              <span class="text-amber-400">•</span>
              Importa funis exportados (áudio, texto, imagem) e guarda mídias numa biblioteca.
            </li>
            <li class="flex gap-2">
              <span class="text-amber-400">•</span>
              Dispara sequências manualmente ou por gatilho (lista branca + contatos pessoais bloqueados).
            </li>
            <li class="flex gap-2">
              <span class="text-amber-400">•</span>
              Centraliza leads, histórico e status da conexão em um painel web.
            </li>
          </ul>
        </div>
      </div>
    </div>
  </section>
</template>
