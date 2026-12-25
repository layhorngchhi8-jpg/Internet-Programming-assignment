<script setup lang="ts">
import { ref } from "vue";
import { useJobsStore } from "../stores/jobs";

const store = useJobsStore();
const fileName = ref("");
const pages = ref(1);
const error = ref<string | null>(null);
const sending = ref(false);

function problem(): string | null {
  if (fileName.value.trim() === "") return "Enter a file name.";
  if (fileName.value.length > 80) return "The file name is too long (80 characters at most).";
  if (!Number.isInteger(pages.value) || pages.value < 1 || pages.value > 50) return "Pages must be a whole number from 1 to 50.";
  return null;
}

async function send() {
  error.value = problem();
  if (error.value) return;
  sending.value = true;
  try {
    // The API answers 202 at once; the progress then arrives over the stream
    await store.submit({ fileName: fileName.value.trim(), pages: pages.value });
    fileName.value = "";
    pages.value = 1;
  } catch (e) {
    error.value = e instanceof Error ? e.message : String(e);
  } finally {
    sending.value = false;
  }
}
</script>

<template>
  <form class="card form" novalidate @submit.prevent="send">
    <label>File name <input v-model="fileName" name="fileName" placeholder="lecture-notes.pdf" /></label>
    <label>Pages <input v-model.number="pages" name="pages" type="number" min="1" max="50" /></label>
    <button type="submit" :disabled="sending">Print</button>
    <p v-if="error" class="error" role="alert">{{ error }}</p>
  </form>
</template>

<style scoped>
.form { display: flex; flex-wrap: wrap; gap: 12px; align-items: end; }
label { display: flex; flex-direction: column; gap: 4px; font-size: 0.9rem; }
input[name="pages"] { width: 80px; }
.error { flex-basis: 100%; margin: 0; }
</style>
