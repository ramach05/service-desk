<script setup lang="ts">
import Button from 'primevue/button';
import type { NuxtError } from '#app';

const props = defineProps<{ error: NuxtError }>();

const { locale } = useI18n();

const messages: Record<string, { ru: string; en: string }> = {
  '404': { ru: 'Страница не найдена', en: 'Page not found' },
  '403': { ru: 'Нет доступа к этой странице', en: 'You do not have access to this page' },
};

const message = computed<string>(() => {
  const entry = messages[String(props.error.statusCode)];
  if (!entry) return props.error.message || 'Unexpected error';
  return locale.value === 'en' ? entry.en : entry.ru;
});
</script>

<template>
  <div class="flex min-h-screen flex-col items-center justify-center gap-4 bg-slate-100 p-6 text-center">
    <div class="text-6xl font-bold text-slate-300">{{ error.statusCode }}</div>
    <p class="text-slate-600">{{ message }}</p>
    <Button label="Home" icon="pi pi-home" @click="clearError({ redirect: '/tickets' })" />
  </div>
</template>
