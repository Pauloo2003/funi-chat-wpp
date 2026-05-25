<script setup>
import Sidebar from "../components/Sidebar.vue";
</script>

<template>
  <div class="flex h-full w-full overflow-hidden">
    <Sidebar />

    <main class="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden border-l border-white/10 bg-panel/40 p-4 md:p-6">
      <router-view class="min-h-0 flex-1" />
    </main>
  </div>
</template>
