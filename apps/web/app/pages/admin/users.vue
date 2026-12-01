<script setup lang="ts">
import { useQuery } from '@tanstack/vue-query';
import type { UserDto } from '@service-desk/shared';
import { usersApi } from '~/utils/api';
import { queryKeys } from '~/utils/query-keys';
import { formatDate } from '~/utils/format';

definePageMeta({ middleware: 'staff' });

const { t, locale } = useI18n();

const agentsQuery = useQuery({
  queryKey: queryKeys.agents,
  queryFn: () => usersApi.listAgents(),
  staleTime: 120_000,
});

const staff = computed<UserDto[]>(() => agentsQuery.data.value ?? []);
</script>

<template>
  <section class="space-y-4">
    <div>
      <h1 class="text-2xl font-semibold text-slate-800">{{ t('admin.usersTitle') }}</h1>
      <p class="text-sm text-slate-500">{{ t('admin.usersHint') }}</p>
    </div>

    <div class="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <table class="w-full text-left text-sm">
        <thead class="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
          <tr>
            <th class="px-4 py-3">{{ t('admin.users.name') }}</th>
            <th class="px-4 py-3">{{ t('admin.users.email') }}</th>
            <th class="px-4 py-3">{{ t('admin.users.role') }}</th>
            <th class="hidden px-4 py-3 md:table-cell">{{ t('admin.users.created') }}</th>
          </tr>
        </thead>
        <tbody data-testid="users-body">
          <tr v-if="agentsQuery.isPending.value">
            <td colspan="4" class="px-4 py-8 text-center text-slate-400">{{ t('common.loading') }}</td>
          </tr>
          <tr v-for="person in staff" v-else :key="person.id" class="border-b border-slate-100 last:border-0">
            <td class="px-4 py-3 font-medium text-slate-800">{{ person.name }}</td>
            <td class="px-4 py-3 text-slate-600">{{ person.email }}</td>
            <td class="px-4 py-3">
              <span class="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600 ring-1 ring-inset ring-slate-200">
                {{ t(`role.${person.role}`) }}
              </span>
            </td>
            <td class="hidden px-4 py-3 text-slate-500 md:table-cell">{{ formatDate(person.createdAt, locale) }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>
