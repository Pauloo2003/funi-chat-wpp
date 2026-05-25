<script setup>
import { onMounted, ref, computed } from "vue";
import { api } from "../services/api";
import {
  isExtensionBackup,
  listExtensionFunnels,
  normalizeImportedFunnel
} from "../utils/legacyFunnelImport.js";
import { mediaFileUrl } from "../utils/media.js";

const funnels = ref([]);
const selectedId = ref(null);
const editorOpen = ref(false);
const name = ref("Funil Principal");
const definition = ref(JSON.stringify({
  steps: [
    { id: 1, type: "message", text: "Ola! Obrigado pelo contato." },
    { id: 2, type: "wait" }
  ]
}, null, 2));
const error = ref("");
const importInfo = ref("");
const saving = ref(false);
const importingAll = ref(false);
const deletingId = ref(null);
const dispatchingId = ref(null);
const dispatchPhone = ref("");
const importProgress = ref("");
const fileInput = ref(null);
const importPicker = ref({ open: false, backup: null, funnels: [] });
const automationEnabled = ref(false);
const automationTrigger = ref("first_inbound");
const automationKeywords = ref("");
const automationCooldown = ref(24);

const load = async () => {
  try {
    funnels.value = await api.get("/funnels");
  } catch (err) {
    error.value = err.message;
  }
};

const syncAutomationFromDefinition = () => {
  try {
    const def = parseDefinitionField();
    const a = def.automation || {};
    automationEnabled.value = Boolean(a.enabled);
    automationTrigger.value = a.trigger || "first_inbound";
    automationKeywords.value = (a.keywords || []).join(", ");
    automationCooldown.value = a.cooldownHours ?? 24;
  } catch {
    automationEnabled.value = false;
    automationTrigger.value = "first_inbound";
    automationKeywords.value = "";
    automationCooldown.value = 24;
  }
};

const buildDefinitionForSave = () => {
  const def = parseDefinitionField();
  def.automation = {
    enabled: automationEnabled.value,
    trigger: automationTrigger.value,
    keywords: automationKeywords.value
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
    oncePerLead: true,
    cooldownHours: Number(automationCooldown.value) || 24
  };
  return def;
};

const selectFunnel = (funnel) => {
  selectedId.value = funnel.id;
  name.value = funnel.name;
  definition.value = JSON.stringify(funnel.definition, null, 2);
  syncAutomationFromDefinition();
  error.value = "";
  importInfo.value = "";
  editorOpen.value = true;
};

const startCreate = () => {
  selectedId.value = null;
  name.value = "Funil Principal";
  definition.value = JSON.stringify({ steps: [], automation: { enabled: false } }, null, 2);
  syncAutomationFromDefinition();
  error.value = "";
  importInfo.value = "";
  editorOpen.value = true;
};

const closeEditor = () => {
  selectedId.value = null;
  error.value = "";
  importInfo.value = "";
  importPicker.value = { open: false, backup: null, funnels: [] };
  editorOpen.value = false;
};

const parseDefinitionField = () => {
  return JSON.parse(definition.value);
};

const validateFunnelDefinition = (raw) => {
  const { definition: normalized } = normalizeImportedFunnel(raw);
  const allowed = new Set(["message", "wait", "condition", "audio", "image", "delay"]);
  const ids = new Set();

  for (let i = 0; i < normalized.steps.length; i++) {
    const step = normalized.steps[i];
    if (typeof step.id === "undefined") throw new Error(`Step index ${i} faltando 'id'`);
    if (ids.has(step.id)) throw new Error(`Step id duplicado: ${step.id}`);
    ids.add(step.id);
    if (!step.type || !allowed.has(step.type)) {
      throw new Error(`Step id ${step.id} tem tipo invalido: ${step.type}`);
    }
    if (step.type === "message" && !step.text) {
      throw new Error(`Step id ${step.id} (message) requer 'text'`);
    }
    if ((step.type === "image" || step.type === "audio") && !step.url && !step.mediaId) {
      throw new Error(`Step id ${step.id} (${step.type}) requer 'url' ou 'mediaId'`);
    }
    if (step.type === "condition") {
      if (!step.contains) throw new Error(`Step id ${step.id} (condition) requer 'contains'`);
      if (!step.ifTrueGoTo && !step.ifFalseGoTo) {
        throw new Error(`Step id ${step.id} (condition) deve ter ifTrueGoTo ou ifFalseGoTo`);
      }
    }
  }

  return normalized;
};

const applyImport = (parsed, funnelIndex = 0) => {
  const result = normalizeImportedFunnel(parsed, { funnelIndex });
  definition.value = JSON.stringify(result.definition, null, 2);
  if (result.name) name.value = result.name;
  error.value = "";
  editorOpen.value = true;
  syncAutomationFromDefinition();

  const stepCount = result.definition.steps.length;
  importInfo.value = `Importado com ${stepCount} passo(s).`;
  if (result.funnelCount > 1) {
    importInfo.value += ` O arquivo contem ${result.funnelCount} funis.`;
  }
};

const confirmExtensionImport = (index) => {
  applyImport(importPicker.value.backup, index);
  importPicker.value = { open: false, backup: null, funnels: [] };
};

const cancelExtensionImport = () => {
  if (importingAll.value) return;
  importPicker.value = { open: false, backup: null, funnels: [] };
  importProgress.value = "";
};

const importAllFromBackup = async () => {
  const backup = importPicker.value.backup;
  const list = importPicker.value.funnels;
  if (!backup || !list.length || importingAll.value) return;

  importingAll.value = true;
  error.value = "";
  importInfo.value = "";
  importProgress.value = "";
  let ok = 0;
  const failures = [];

  for (let i = 0; i < list.length; i++) {
    const item = list[i];
    importProgress.value = `Importando ${i + 1} de ${list.length}: ${item.name}...`;
    try {
      const result = normalizeImportedFunnel(backup, { funnelIndex: i });
      const normalized = validateFunnelDefinition(result.definition);
      await api.post("/funnels", {
        name: result.name || item.name,
        definition: normalized,
        isActive: false
      });
      ok += 1;
    } catch (err) {
      failures.push(`${item.name}: ${err.message || String(err)}`);
    }
  }

  importingAll.value = false;
  importProgress.value = "";
  importPicker.value = { open: false, backup: null, funnels: [] };
  editorOpen.value = false;

  await load();
  importInfo.value = `${ok} funil(is) importado(s) com sucesso.`;
  if (failures.length) {
    error.value = `Falha em ${failures.length}: ${failures.join(" | ")}`;
  }
};

const save = async () => {
  saving.value = true;
  error.value = "";
  try {
    const normalized = validateFunnelDefinition(buildDefinitionForSave());
    const payload = {
      name: name.value,
      definition: normalized,
      isActive: false
    };

    if (selectedId.value) {
      await api.put(`/funnels/${selectedId.value}`, payload);
    } else {
      await api.post("/funnels", payload);
    }

    closeEditor();
    await load();
  } catch (err) {
    error.value = err.message;
  } finally {
    saving.value = false;
  }
};

const saveWithValidation = async () => {
  if (validationError.value) {
    error.value = validationError.value;
    return;
  }
  await save();
};

const sendFunnel = async (funnel) => {
  const phone = dispatchPhone.value.replace(/\D/g, "");
  if (!phone) {
    error.value = "Informe o telefone com DDI e DDD (ex: 5511999999999)";
    return;
  }

  dispatchingId.value = funnel.id;
  error.value = "";
  importInfo.value = "";

  try {
    const result = await api.post(`/funnels/${funnel.id}/dispatch`, { phone });
    importInfo.value = `Funil "${funnel.name}" enviado para ${result.phone || phone}. Verifique o WhatsApp do aparelho conectado no QR.`;
  } catch (err) {
    error.value = err.message;
  } finally {
    dispatchingId.value = null;
  }
};

const removeFunnel = async (funnel) => {
  const label = funnel.name || `Funil #${funnel.id}`;
  if (!window.confirm(`Excluir "${label}"? O progresso dos leads neste funil tambem sera removido.`)) {
    return;
  }

  deletingId.value = funnel.id;
  error.value = "";
  try {
    await api.delete(`/funnels/${funnel.id}`);
    if (selectedId.value === funnel.id) closeEditor();
    await load();
    importInfo.value = `"${label}" excluido.`;
  } catch (err) {
    error.value = err.message;
  } finally {
    deletingId.value = null;
  }
};

const onFileChange = async (e) => {
  error.value = "";
  importInfo.value = "";
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  try {
    const text = await file.text();
    if (!text.trim()) {
      throw new Error("Arquivo vazio. Salve o JSON no editor antes de importar.");
    }
    const parsed = JSON.parse(text);

    if (isExtensionBackup(parsed)) {
      const list = listExtensionFunnels(parsed);
      importPicker.value = { open: true, backup: parsed, funnels: list };
      if (list.length === 1) {
        await importAllFromBackup();
      }
      return;
    }

    applyImport(parsed, 0);
    editorOpen.value = true;
  } catch (err) {
    error.value = `JSON invalido: ${err.message}`;
  } finally {
    e.target.value = null;
  }
};

onMounted(load);

const validationError = computed(() => {
  try {
    validateFunnelDefinition(buildDefinitionForSave());
    return null;
  } catch (err) {
    return err.message || String(err);
  }
});

const isEditing = computed(() => Boolean(selectedId.value));

const triggerFile = () => {
  const el = fileInput.value;
  if (el && typeof el.click === "function") el.click();
};

const selectedFunnel = computed(() => funnels.value.find((f) => f.id === selectedId.value) || null);

const editorMediaSteps = computed(() => {
  try {
    const def = parseDefinitionField();
    return (def.steps || [])
      .map((step, index) => ({ ...step, order: index + 1 }))
      .filter((step) => step.type === "audio" || step.type === "image");
  } catch {
    return [];
  }
});

const stepPreviewSrc = (step) => {
  if (step.mediaId) return mediaFileUrl(step.mediaId);
  if (step.url && !step.url.startsWith("data:")) return step.url;
  if (step.url && step.url.startsWith("data:")) return step.url;
  return "";
};
</script>

<template>
  <section class="flex h-full min-h-0 flex-col">
    <div class="mb-4 flex shrink-0 items-center justify-between">
      <div class="flex items-center gap-3">
        <button
          v-if="editorOpen"
          class="btn-muted"
          type="button"
          @click="closeEditor"
        >
          Voltar
        </button>
        <h1 class="font-display text-2xl">Funis</h1>
      </div>
      <button class="btn-muted" type="button" @click="load">Atualizar</button>
    </div>

    <p v-if="error" class="mb-3 shrink-0 text-sm text-red-300">{{ error }}</p>
    <p v-if="importInfo" class="mb-3 shrink-0 text-sm text-amber-300">{{ importInfo }}</p>
    <p v-if="importProgress" class="mb-3 shrink-0 text-sm text-zinc-300">{{ importProgress }}</p>

    <input ref="fileInput" type="file" accept="application/json" class="hidden" @change="onFileChange" />

    <div
      v-if="importPicker.open && !editorOpen"
      class="mb-4 shrink-0 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4"
    >
      <p class="text-sm font-medium text-amber-200">
        Backup com {{ importPicker.funnels.length }} funis
      </p>
      <p class="mt-1 text-xs text-zinc-400">
        Importe todos de uma vez ou escolha um para editar antes de salvar.
      </p>
      <div class="mt-3 flex flex-wrap gap-2">
        <button
          class="btn-primary"
          type="button"
          :disabled="importingAll"
          @click="importAllFromBackup"
        >
          {{ importingAll ? "Importando..." : `Importar todos (${importPicker.funnels.length})` }}
        </button>
        <button
          v-for="f in importPicker.funnels"
          :key="f.id"
          class="btn-muted"
          type="button"
          :disabled="importingAll"
          @click="confirmExtensionImport(f.index)"
        >
          {{ f.name }} ({{ f.itemCount }} itens)
        </button>
        <button class="btn-muted" type="button" :disabled="importingAll" @click="cancelExtensionImport">
          Cancelar
        </button>
      </div>
    </div>

    <div v-if="!editorOpen" class="flex min-h-0 flex-1 flex-col">
      <div class="mb-4 flex shrink-0 flex-wrap gap-2">
        <button class="btn-primary" type="button" @click="startCreate">Novo funil</button>
        <button class="btn-muted" type="button" :disabled="importingAll" @click="triggerFile">Importar JSON</button>
      </div>

      <div class="card mb-4 shrink-0 p-4">
        <label class="text-sm text-zinc-300">Telefone do destinatario</label>
        <input
          v-model="dispatchPhone"
          class="input mt-1"
          placeholder="5511999999999 ou 11999999999"
        />
        <p class="mt-2 text-xs text-zinc-500">
          Use o numero com DDI 55 (ex: 5511984102329). Sem o 55 o WhatsApp nao encontra o contato.
          As mensagens saem na conta que voce conectou no QR Code — confira esse aparelho no celular.
        </p>
      </div>

      <div class="min-h-0 flex-1 overflow-auto">
        <div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <div v-for="funnel in funnels" :key="funnel.id" class="card p-4">
            <p class="font-semibold">{{ funnel.name }}</p>
            <p class="text-xs text-zinc-400">ID: {{ funnel.id }}</p>

            <div class="mt-3 flex flex-wrap gap-2">
              <button
                class="btn-primary"
                type="button"
                :disabled="dispatchingId === funnel.id"
                @click="sendFunnel(funnel)"
              >
                {{ dispatchingId === funnel.id ? "Enviando..." : "Enviar funil" }}
              </button>
              <button class="btn-muted" type="button" @click="selectFunnel(funnel)">Editar</button>
              <button
                class="btn-danger"
                type="button"
                :disabled="deletingId === funnel.id"
                @click="removeFunnel(funnel)"
              >
                {{ deletingId === funnel.id ? "Excluindo..." : "Excluir" }}
              </button>
            </div>
          </div>
        </div>

        <p v-if="!funnels.length" class="text-sm text-zinc-400">Nenhum funil cadastrado. Crie o primeiro.</p>
      </div>
    </div>

    <div v-else class="card flex min-h-0 flex-1 flex-col p-4 md:p-6">
      <div class="mb-4 flex shrink-0 flex-wrap items-center justify-between gap-3">
        <h2 class="font-semibold">{{ isEditing ? "Editando: " + name : "Criar novo funil" }}</h2>
        <div v-if="isEditing && selectedFunnel" class="flex flex-wrap items-center gap-2">
          <button
            class="btn-danger"
            type="button"
            :disabled="deletingId === selectedId"
            @click="removeFunnel(selectedFunnel)"
          >
            {{ deletingId === selectedId ? "Excluindo..." : "Excluir funil" }}
          </button>
        </div>
      </div>

      <label class="shrink-0 text-sm text-zinc-300">Nome do funil</label>
      <input v-model="name" class="input mt-1 shrink-0" />

      <div class="mt-4 shrink-0 rounded-xl border border-blue-500/20 bg-blue-500/5 p-4">
        <p class="text-sm font-medium text-zinc-200">Automação deste funil</p>
        <p class="mt-1 text-xs text-zinc-500">
          Só roda se a automação global estiver ligada (Dashboard) e o contato estiver na lista branca.
        </p>
        <label class="mt-3 flex items-center gap-2 text-sm text-zinc-300">
          <input v-model="automationEnabled" type="checkbox" class="rounded" />
          Ativar automação para este funil
        </label>
        <div v-if="automationEnabled" class="mt-3 grid gap-3 sm:grid-cols-2">
          <div>
            <label class="text-xs text-zinc-400">Gatilho</label>
            <select v-model="automationTrigger" class="input mt-1">
              <option value="first_inbound">Primeira mensagem do lead</option>
              <option value="keyword">Palavra-chave na mensagem</option>
              <option value="any_inbound">Qualquer mensagem (cuidado)</option>
            </select>
          </div>
          <div>
            <label class="text-xs text-zinc-400">Cooldown (horas)</label>
            <input v-model.number="automationCooldown" type="number" min="1" class="input mt-1" />
          </div>
          <div v-if="automationTrigger === 'keyword'" class="sm:col-span-2">
            <label class="text-xs text-zinc-400">Palavras (separadas por vírgula)</label>
            <input
              v-model="automationKeywords"
              class="input mt-1"
              placeholder="preço, quero, info"
            />
          </div>
        </div>
      </div>

      <label class="mt-4 block shrink-0 text-sm text-zinc-300">JSON do funil</label>
      <p class="mt-1 shrink-0 text-xs text-zinc-500">
        Aceita backup com <code class="text-zinc-400">funnels</code> + <code class="text-zinc-400">objectsList</code>
        ou formato nativo <code class="text-zinc-400">{ "steps": [...] }</code>.
      </p>
      <div class="mb-2 mt-2 flex shrink-0 flex-wrap gap-2">
        <button class="btn-muted" type="button" @click="triggerFile">Importar JSON</button>
        <button class="btn-muted" type="button" @click="definition = JSON.stringify({ steps: [] }, null, 2)">Limpar</button>
      </div>

      <textarea
        v-model="definition"
        class="input mt-1 min-h-[200px] resize-none font-mono text-xs lg:min-h-[240px]"
        placeholder='{"steps":[{"id":1,"type":"message","text":"Ola"},{"id":2,"type":"wait"}]}'
      ></textarea>

      <div v-if="editorMediaSteps.length" class="mt-4 shrink-0 rounded-xl border border-white/10 bg-black/20 p-4">
        <p class="mb-3 text-sm font-medium text-zinc-200">Preview de midias no funil</p>
        <p class="mb-3 text-xs text-zinc-500">
          Passos com base64 embutido aparecem apos salvar ou em Midias → Extrair midias dos funis.
        </p>
        <div class="max-h-56 space-y-3 overflow-auto">
          <div
            v-for="step in editorMediaSteps"
            :key="`${step.id}-${step.mediaId || 'url'}`"
            class="rounded-lg bg-white/5 p-3"
          >
            <p class="text-xs text-zinc-400">
              Passo {{ step.order }} · {{ step.type }}
              <span v-if="step.mediaId"> · biblioteca #{{ step.mediaId }}</span>
              <span v-else-if="step.url?.startsWith('data:')"> · base64 (salve ou extraia na biblioteca)</span>
            </p>
            <audio
              v-if="step.type === 'audio' && stepPreviewSrc(step)"
              class="mt-2 w-full"
              controls
              preload="metadata"
              :src="stepPreviewSrc(step)"
            />
            <img
              v-else-if="step.type === 'image' && stepPreviewSrc(step)"
              class="mt-2 max-h-32 rounded object-contain"
              alt="preview"
              :src="stepPreviewSrc(step)"
            />
          </div>
        </div>
      </div>

      <p v-if="validationError" class="mt-2 shrink-0 text-sm text-red-300">Validação: {{ validationError }}</p>

      <div class="mt-4 flex shrink-0 flex-wrap gap-2">
        <button class="btn-primary" type="button" :disabled="saving || validationError" @click="saveWithValidation">
          {{ saving ? "Salvando..." : selectedId ? "Atualizar funil" : "Salvar funil" }}
        </button>
        <button class="btn-muted" type="button" @click="closeEditor">Cancelar</button>
      </div>
    </div>
  </section>
</template>
