<script setup lang="ts">
import { statusText } from "../format";
import type { PrintJob } from "../types";

defineProps<{ jobs: PrintJob[] }>();
defineEmits<{ cancel: [id: number] }>();
</script>

<template>
  <p v-if="jobs.length === 0" class="muted">No print jobs. Send one above.</p>
  <ul v-else class="jobs">
    <li v-for="job in jobs" :key="job.id" class="card job" :class="job.status" :data-id="job.id">
      <div class="top">
        <strong>{{ job.fileName }}</strong>
        <span class="muted">#{{ job.id }} · {{ job.pages }} page(s)</span>
        <button v-if="job.status === 'queued'" type="button" class="secondary" @click="$emit('cancel', job.id)">
          Cancel
        </button>
      </div>
      <progress :value="job.printed" :max="job.pages" :aria-label="`${job.fileName}: ${job.printed} of ${job.pages} pages`"></progress>
      <p class="status">{{ statusText(job) }}</p>
    </li>
  </ul>
</template>

<style scoped>
.jobs { list-style: none; padding: 0; margin: 0; }
.top { display: flex; gap: 12px; align-items: baseline; }
.top button { margin-left: auto; }
progress { width: 100%; height: 12px; margin-top: 8px; }
.status { margin: 6px 0 0; font-size: 0.9rem; }
.retrying .status { color: #92400e; }
.failed .status { color: #b91c1c; }
.done .status { color: #166534; }
</style>
