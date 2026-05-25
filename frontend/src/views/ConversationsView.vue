<script setup>
import { onMounted, ref, watch } from "vue";
import { api } from "../services/api";

const leads = ref([]);
const funnels = ref([]);
const selectedLeadId = ref(null);
const selectedFunnelId = ref(null);
const messages = ref([]);
const text = ref("");
const newPhone = ref("");
const newName = ref("");
const newAllowAutomation = ref(true);
const newIsPersonal = ref(false);
const savingLeadFlags = ref(false);
const error = ref("");
const info = ref("");
const sendingFunnel = ref(false);
const creatingLead = ref(false);

const selectedLead = () => leads.value.find((item) => item.id === selectedLeadId.value);

const loadLeads = async (preferLeadId = null) => {
  try {
    leads.value = await api.get("/conversations/leads");
    if (preferLeadId && leads.value.some((l) => l.id === preferLeadId)) {
      selectedLeadId.value = preferLeadId;
    } else if (!selectedLeadId.value && leads.value.length) {
      selectedLeadId.value = leads.value[0].id;
    }
  } catch (err) {
    error.value = err.message;
  }
};

const loadFunnels = async () => {
  try {
    funnels.value = await api.get("/funnels");
    if (!selectedFunnelId.value && funnels.value.length) {
      selectedFunnelId.value = funnels.value[0].id;
    }
  } catch (err) {
    error.value = err.message;
  }
};

const loadMessages = async () => {
  if (!selectedLeadId.value) return;
  try {
    messages.value = await api.get(`/conversations/${selectedLeadId.value}/messages`);
  } catch (err) {
    error.value = err.message;
  }
};

const startNewConversation = async () => {
  creatingLead.value = true;
  error.value = "";
  info.value = "";

  try {
    const lead = await api.post("/conversations/leads", {
      phone: newPhone.value,
      name: newName.value.trim() || undefined,
      allowAutomation: newIsPersonal.value ? false : newAllowAutomation.value,
      isPersonal: newIsPersonal.value
    });

    const exists = leads.value.some((l) => l.id === lead.id);
    if (!exists) {
      leads.value = [lead, ...leads.value];
    } else {
      await loadLeads(lead.id);
    }

    selectedLeadId.value = lead.id;
    newPhone.value = "";
    newName.value = "";
    newAllowAutomation.value = true;
    newIsPersonal.value = false;
    info.value = `Conversa aberta com ${lead.phone}`;
    await loadMessages();
  } catch (err) {
    error.value = err.message;
  } finally {
    creatingLead.value = false;
  }
};

const saveLeadFlags = async () => {
  const lead = selectedLead();
  if (!lead) return;

  savingLeadFlags.value = true;
  error.value = "";
  try {
    const updated = await api.patch(`/conversations/leads/${lead.id}`, {
      allowAutomation: lead.isPersonal ? false : lead.allowAutomation,
      isPersonal: lead.isPersonal
    });
    const idx = leads.value.findIndex((l) => l.id === lead.id);
    if (idx >= 0) leads.value[idx] = { ...leads.value[idx], ...updated };
    info.value = "Preferências do contato salvas.";
  } catch (err) {
    error.value = err.message;
  } finally {
    savingLeadFlags.value = false;
  }
};

const onPersonalToggle = (lead) => {
  if (lead.isPersonal) lead.allowAutomation = false;
};

const send = async () => {
  if (!selectedLeadId.value || !text.value) return;
  try {
    await api.post(`/conversations/${selectedLeadId.value}/messages`, { text: text.value });
    text.value = "";
    await loadMessages();
    await loadLeads(selectedLeadId.value);
  } catch (err) {
    error.value = err.message;
  }
};

const sendFunnel = async () => {
  const lead = selectedLead();
  if (!lead || !selectedFunnelId.value) return;

  sendingFunnel.value = true;
  error.value = "";
  info.value = "";

  try {
    const result = await api.post(`/funnels/${selectedFunnelId.value}/dispatch`, {
      phone: lead.phone
    });
    info.value = `Funil enviado para ${result.phone || lead.phone}. Confira o WhatsApp do celular que escaneou o QR Code.`;
    await loadMessages();
    await loadLeads(selectedLeadId.value);
  } catch (err) {
    error.value = err.message;
  } finally {
    sendingFunnel.value = false;
  }
};

watch(selectedLeadId, loadMessages);
watch(newIsPersonal, (v) => {
  if (v) newAllowAutomation.value = false;
});

onMounted(async () => {
  await Promise.all([loadLeads(), loadFunnels()]);
  await loadMessages();
});
</script>

<template>
  <section class="flex h-full min-h-0 flex-col">
    <div class="mb-4 flex shrink-0 flex-wrap items-center justify-between gap-3">
      <h1 class="font-display text-2xl">Conversas</h1>
      <button class="btn-muted" type="button" @click="loadLeads()">Atualizar</button>
    </div>

    <p class="mb-3 shrink-0 rounded-lg border border-blue-500/20 bg-blue-500/5 p-3 text-xs text-zinc-400">
      Contatos não cadastrados aqui <strong class="text-zinc-300">não aparecem</strong> e
      <strong class="text-zinc-300">não recebem</strong> funil automático. Marque só leads comerciais.
    </p>

    <p v-if="error" class="mb-3 shrink-0 text-sm text-red-300">{{ error }}</p>
    <p v-if="info" class="mb-3 shrink-0 text-sm text-amber-300">{{ info }}</p>

    <div class="grid min-h-0 flex-1 gap-4 lg:grid-cols-[300px_1fr]">
      <aside class="card flex min-h-0 flex-col p-3">
        <p class="mb-2 text-sm font-medium text-zinc-200">Nova conversa (comercial)</p>
        <input
          v-model="newPhone"
          class="input mb-2"
          placeholder="5511999999999 ou 11999999999"
          @keyup.enter="startNewConversation"
        />
        <input
          v-model="newName"
          class="input mb-2"
          placeholder="Nome (opcional)"
          @keyup.enter="startNewConversation"
        />
        <label class="mb-2 flex items-center gap-2 text-xs text-zinc-400">
          <input v-model="newAllowAutomation" type="checkbox" class="rounded" :disabled="newIsPersonal" />
          Permitir automação neste contato
        </label>
        <label class="mb-2 flex items-center gap-2 text-xs text-zinc-400">
          <input v-model="newIsPersonal" type="checkbox" class="rounded" />
          Contato pessoal (nunca automatizar)
        </label>
        <button
          class="btn-primary mb-3 w-full"
          type="button"
          :disabled="creatingLead"
          @click="startNewConversation"
        >
          {{ creatingLead ? "Abrindo..." : "Abrir conversa" }}
        </button>

        <div class="min-h-0 flex-1 overflow-auto border-t border-white/10 pt-3">
          <button
            v-for="lead in leads"
            :key="lead.id"
            type="button"
            class="mb-2 w-full rounded-lg p-3 text-left transition"
            :class="selectedLeadId === lead.id ? 'bg-amber-500 text-zinc-900' : 'bg-white/5 hover:bg-white/10'"
            @click="selectedLeadId = lead.id"
          >
            <p class="font-semibold">{{ lead.name || lead.phone }}</p>
            <p class="text-xs opacity-80">{{ lead.phone }}</p>
            <p class="mt-1 flex flex-wrap gap-1 text-[10px]">
              <span
                v-if="lead.isPersonal"
                class="rounded bg-red-500/20 px-1.5 py-0.5 text-red-200"
              >Pessoal</span>
              <span
                v-else-if="lead.allowAutomation"
                class="rounded bg-emerald-500/20 px-1.5 py-0.5 text-emerald-200"
              >Auto OK</span>
              <span v-else class="rounded bg-zinc-500/30 px-1.5 py-0.5">Só manual</span>
            </p>
          </button>
          <p v-if="!leads.length" class="text-sm text-zinc-400">Nenhum contato cadastrado.</p>
        </div>
      </aside>

      <div class="card flex min-h-0 flex-col p-4">
        <p class="mb-3 shrink-0 text-sm text-zinc-400">
          Contato:
          {{
            selectedLead()?.name
              ? `${selectedLead().name} (${selectedLead()?.phone})`
              : selectedLead()?.phone || "nenhum"
          }}
        </p>

        <div
          v-if="selectedLead()"
          class="mb-4 shrink-0 rounded-xl border border-white/10 bg-black/20 p-3"
        >
          <p class="mb-2 text-sm font-medium text-zinc-200">Proteção deste contato</p>
          <label class="mb-2 flex items-center gap-2 text-sm text-zinc-300">
            <input
              v-model="selectedLead().isPersonal"
              type="checkbox"
              class="rounded"
              @change="onPersonalToggle(selectedLead())"
            />
            Contato pessoal (bloqueia automação)
          </label>
          <label class="mb-3 flex items-center gap-2 text-sm text-zinc-300">
            <input
              v-model="selectedLead().allowAutomation"
              type="checkbox"
              class="rounded"
              :disabled="selectedLead().isPersonal"
            />
            Permitir automação (lista branca)
          </label>
          <button
            class="btn-muted text-xs"
            type="button"
            :disabled="savingLeadFlags"
            @click="saveLeadFlags"
          >
            {{ savingLeadFlags ? "Salvando…" : "Salvar preferências" }}
          </button>
        </div>

        <div v-if="selectedLead() && !selectedLead().isPersonal" class="mb-3 flex shrink-0 flex-wrap gap-2">
          <select v-model="selectedFunnelId" class="input max-w-xs">
            <option v-for="f in funnels" :key="f.id" :value="f.id">{{ f.name }}</option>
          </select>
          <button
            class="btn-primary"
            type="button"
            :disabled="!selectedFunnelId || sendingFunnel"
            @click="sendFunnel"
          >
            {{ sendingFunnel ? "Enviando funil..." : "Enviar funil (manual)" }}
          </button>
        </div>

        <div v-else-if="selectedLead()?.isPersonal" class="mb-3 shrink-0 text-sm text-zinc-500">
          Contato pessoal: apenas histórico manual, sem funil.
        </div>

        <div v-else class="mb-3 shrink-0 text-sm text-zinc-500">
          Cadastre um contato comercial na lista ao lado.
        </div>

        <div class="min-h-0 flex-1 space-y-2 overflow-auto">
          <p v-if="selectedLead() && !messages.length" class="text-sm text-zinc-500">
            Sem mensagens ainda. Envie um texto ou um funil.
          </p>
          <div
            v-for="item in messages"
            :key="item.id"
            class="max-w-[80%] rounded-xl px-3 py-2 text-sm"
            :class="item.direction === 'OUT' ? 'ml-auto bg-amber-500 text-zinc-900' : 'bg-white/10 text-white'"
          >
            <p>{{ item.text || item.type }}</p>
            <p class="mt-1 text-[10px] opacity-70">{{ new Date(item.createdAt).toLocaleString() }}</p>
          </div>
        </div>

        <div v-if="selectedLead() && !selectedLead().isPersonal" class="mt-3 flex shrink-0 gap-2">
          <input v-model="text" class="input" placeholder="Mensagem avulsa (manual)" @keyup.enter="send" />
          <button class="btn-muted shrink-0" type="button" @click="send">Enviar texto</button>
        </div>
      </div>
    </div>
  </section>
</template>
