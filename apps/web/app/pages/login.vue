<script setup lang="ts">
import Button from 'primevue/button';
import InputText from 'primevue/inputtext';

import { ApiError } from '~/utils/api';
import { useAuthStore } from '~/stores/auth';

definePageMeta({ layout: 'auth' });

const { t } = useI18n();
const auth = useAuthStore();
const router = useRouter();

const email = ref('eve@example.com');
const password = ref('Passw0rd!');
const loading = ref(false);
const error = ref<string | null>(null);

const demos = [
  { label: () => t('auth.demoRequester'), email: 'eve@example.com' },
  { label: () => t('auth.demoAgent'), email: 'bob@servicedesk.local' },
  { label: () => t('auth.demoAdmin'), email: 'admin@servicedesk.local' },
];

async function submit(): Promise<void> {
  if (loading.value) return;
  error.value = null;
  loading.value = true;
  try {
    await auth.login(email.value.trim(), password.value);
    await router.push('/tickets');
  } catch (caught) {
    error.value = caught instanceof ApiError ? caught.message : t('auth.invalid');
  } finally {
    loading.value = false;
  }
}

function useDemo(demoEmail: string): void {
  email.value = demoEmail;
  password.value = 'Passw0rd!';
  void submit();
}
</script>

<template>
  <div class="rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
    <div class="mb-6 flex items-center gap-3">
      <span class="flex h-10 w-10 items-center justify-center rounded-lg bg-[color:var(--color-brand)] text-white">
        <i class="pi pi-headphones" />
      </span>
      <div>
        <h1 class="text-xl font-semibold text-slate-800">{{ t('auth.loginTitle') }}</h1>
        <p class="text-sm text-slate-500">{{ t('auth.subtitle') }}</p>
      </div>
    </div>

    <form class="space-y-4" data-testid="login-form" @submit.prevent="submit">
      <div class="flex flex-col gap-1">
        <label for="email" class="text-sm font-medium text-slate-700">{{ t('auth.email') }}</label>
        <InputText
          id="email"
          v-model="email"
          type="email"
          autocomplete="username"
          data-testid="login-email"
          required
        />
      </div>
      <div class="flex flex-col gap-1">
        <label for="password" class="text-sm font-medium text-slate-700">{{ t('auth.password') }}</label>
        <InputText
          id="password"
          v-model="password"
          type="password"
          autocomplete="current-password"
          data-testid="login-password"
          required
        />
      </div>

      <p v-if="error" class="text-sm text-red-600" data-testid="login-error">{{ error }}</p>

      <Button type="submit" :loading="loading" class="w-full" data-testid="login-submit">
        {{ t('auth.login') }}
      </Button>
    </form>

    <div class="mt-6 border-t border-slate-100 pt-4">
      <p class="mb-2 text-xs uppercase tracking-wide text-slate-400">{{ t('auth.demoHint') }}</p>
      <div class="flex flex-wrap gap-2">
        <Button
          v-for="demo in demos"
          :key="demo.email"
          size="small"
          severity="secondary"
          outlined
          :label="demo.label()"
          data-testid="demo-login"
          @click="useDemo(demo.email)"
        />
      </div>
    </div>
  </div>
</template>
