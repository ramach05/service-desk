<script setup lang="ts">
import Button from 'primevue/button';
import Menu from 'primevue/menu';
import Select from 'primevue/select';
import Tag from 'primevue/tag';

import { useAuthStore } from '~/stores/auth';
import { useRealtimeStore } from '~/stores/realtime';

const { t, locale, locales, setLocale } = useI18n();
const auth = useAuthStore();
const realtime = useRealtimeStore();
const router = useRouter();

realtime.track();

const userMenu = ref<InstanceType<typeof Menu> | null>(null);
const localeOptions = computed(() =>
  (locales.value as Array<{ code: string; name?: string }>).map((item) => ({ code: item.code, name: item.name ?? item.code })),
);

const statusMeta = computed(() => {
  switch (realtime.status) {
    case 'connected':
      return { icon: 'pi pi-circle-fill', severity: 'success' as const, label: t('realtime.connected') };
    case 'connecting':
      return { icon: 'pi pi-circle', severity: 'warning' as const, label: t('realtime.connecting') };
    default:
      return { icon: 'pi pi-circle', severity: 'secondary' as const, label: t('realtime.disconnected') };
  }
});

const userItems = computed(() => [
  {
    label: `${t('auth.name')}: ${auth.user?.name ?? ''}`,
    disabled: true,
  },
  {
    label: `${t('admin.users.role')}: ${auth.user ? t(`role.${auth.user.role}`) : ''}`,
    disabled: true,
  },
  { separator: true },
  {
    label: t('nav.logout'),
    icon: 'pi pi-sign-out',
    command: () => void signOut(),
  },
]);

async function signOut(): Promise<void> {
  await auth.logout();
  await router.push('/login');
}

function toggleUserMenu(event: Event): void {
  userMenu.value?.toggle(event);
}
</script>

<template>
  <header class="border-b border-slate-200 bg-white">
    <div class="page-container flex h-16 items-center gap-4">
      <NuxtLink to="/tickets" class="flex items-center gap-2 font-semibold text-slate-800">
        <span class="flex h-8 w-8 items-center justify-center rounded-md bg-[color:var(--color-brand)] text-white">
          <i class="pi pi-headphones text-sm" />
        </span>
        <span class="hidden sm:inline">{{ t('common.appName') }}</span>
      </NuxtLink>

      <nav class="ml-2 flex items-center gap-1">
        <NuxtLink to="/tickets">
          <Button :label="t('nav.tickets')" text severity="secondary" icon="pi pi-inbox" />
        </NuxtLink>
        <NuxtLink to="/tickets/new">
          <Button :label="t('nav.newTicket')" text severity="secondary" icon="pi pi-plus" />
        </NuxtLink>
        <NuxtLink v-if="auth.isStaff" to="/dashboard">
          <Button :label="t('nav.dashboard')" text severity="secondary" icon="pi pi-chart-bar" />
        </NuxtLink>
        <template v-if="auth.isAdmin">
          <NuxtLink to="/admin/categories">
            <Button :label="t('nav.categories')" text severity="secondary" icon="pi pi-tags" />
          </NuxtLink>
          <NuxtLink to="/admin/users">
            <Button :label="t('nav.users')" text severity="secondary" icon="pi pi-users" />
          </NuxtLink>
        </template>
      </nav>

      <div class="ml-auto flex items-center gap-3">
        <Tag
          :icon="statusMeta.icon"
          :severity="statusMeta.severity"
          :value="statusMeta.label"
          data-testid="realtime-status"
        />
        <Select
          v-model="locale"
          :options="localeOptions"
          option-label="name"
          option-value="code"
          class="w-32"
          @update:model-value="(value: string) => setLocale(value as 'ru' | 'en')"
        />
        <Button
          severity="secondary"
          outlined
          :label="auth.user?.name ?? ''"
          icon="pi pi-user"
          data-testid="user-menu"
          @click="toggleUserMenu"
        />
      </div>
    </div>
    <Menu ref="userMenu" :model="userItems" :popup="true" />
  </header>
</template>
