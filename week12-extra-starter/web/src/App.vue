<script setup lang="ts">
import { onMounted, onUnmounted, ref, shallowRef } from "vue";
import { storeToRefs } from "pinia";
import JobForm from "./components/JobForm.vue";
import JobList from "./components/JobList.vue";
import LiveBadge from "./components/LiveBadge.vue";
import { startLive } from "./live";
import { useJobsStore } from "./stores/jobs";

const store = useJobsStore();
const { jobs, waiting, error } = storeToRefs(store);
const cancelError = ref<string | null>(null);

// Opening the stream also loads the list (see the "open" listener in live.ts)
const live = shallowRef<ReturnType<typeof startLive> | null>(null);
onMounted(() => (live.value = startLive()));
onUnmounted(() => live.value?.stop());

async function cancel(id: number) {
  cancelError.value = null;
  try {
    await store.cancel(id);
  } catch (e) {
    cancelError.value = e instanceof Error ? e.message : String(e);
  }
}
</script>

<template>
  <main>
    <header class="header">
      <div>
        <h1>Campus Print Queue</h1>
        <p class="muted">{{ waiting }} job(s) waiting · one printer, one job at a time</p>
      </div>
      <LiveBadge :status="live?.status.value ?? 'connecting'" />
    </header>
    <JobForm />
    <p v-if="error" class="error" role="alert">Could not load the jobs: {{ error }}</p>
    <p v-if="cancelError" class="error" role="alert">{{ cancelError }}</p>
    <JobList :jobs="jobs" @cancel="cancel" />
  </main>
</template>

<style scoped>
.header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
.header p { margin: 4px 0 0; }
</style>
