<script setup lang="ts">
import type { LiveStatus } from "../live";

defineProps<{ status: LiveStatus }>();
const labels: Record<LiveStatus, string> = {
  connecting: "Connecting…",
  live: "Live",
  reconnecting: "Reconnecting…",
};
</script>

<template>
  <span class="badge" :class="status" role="status">{{ labels[status] }}</span>
</template>

<style scoped>
.badge { padding: 4px 10px; border-radius: 999px; font-size: 0.85rem; background: #e5e7eb; }
.badge::before { content: "●"; margin-right: 6px; }
.live { background: #dcfce7; color: #166534; }
.reconnecting { background: #fef3c7; color: #92400e; }
</style>
